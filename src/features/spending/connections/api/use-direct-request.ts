import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { onlineManager, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { tokenStore } from '@/shared/lib/api/token-store';
import { invalidateConnections } from './invalidate-connections';

export function useMountedRef(): RefObject<boolean> {
    const mountedRef: RefObject<boolean> = useRef<boolean>(true);
    useEffect((): (() => void) => {
        mountedRef.current = true;
        return (): void => {
            mountedRef.current = false;
        };
    }, []);
    return mountedRef;
}

interface RequestSnapshot<TData> {
    readonly isPending: boolean;
    readonly isSuccess: boolean;
    readonly isError: boolean;
    readonly data: TData | undefined;
    readonly error: Error | null;
}

export interface DirectRequestResult<TData, TArg> extends RequestSnapshot<TData> {
    readonly mutate: (arg: TArg) => void;
    readonly mutateAsync: (arg: TArg) => Promise<TData>;
    readonly reset: () => void;
}

type GuardOptions<TData> = {
    readonly signal?: AbortSignal;
    readonly onFreshSuccess?: (data: TData) => Promise<void> | void;
    readonly onFreshError?: () => Promise<void> | void;
};

const IDLE: RequestSnapshot<never> = { isPending: false, isSuccess: false, isError: false, data: undefined, error: null };
const PENDING: RequestSnapshot<never> = { isPending: true, isSuccess: false, isError: false, data: undefined, error: null };

export async function runGuardedRequest<TData>(execute: () => Promise<TData>, options: GuardOptions<TData> = {}): Promise<TData> {
    if (!onlineManager.isOnline() || (typeof navigator !== 'undefined' && !navigator.onLine)) {
        throw new TypeError('Failed to fetch');
    }
    const session: { ended: boolean } = { ended: false };
    const unsubscribe: () => void = tokenStore.subscribe((token: string | null): void => {
        if (token === null) {
            session.ended = true;
        }
    });
    const isFresh = (): boolean => options.signal?.aborted !== true && !session.ended;
    try {
        const data: TData = await execute();
        if (isFresh() && options.onFreshSuccess !== undefined) {
            await options.onFreshSuccess(data);
        }
        return data;
    } catch (error: unknown) {
        if (isFresh() && options.onFreshError !== undefined) {
            await options.onFreshError();
        }
        throw error;
    } finally {
        unsubscribe();
    }
}

export function useDirectRequest<TData, TArg>(
    execute: (arg: TArg) => Promise<TData>,
    onFreshSuccess?: (data: TData) => Promise<void> | void,
    onFreshError?: () => Promise<void> | void
): DirectRequestResult<TData, TArg> {
    const [state, setState] = useState<RequestSnapshot<TData>>(IDLE);
    const reset: () => void = useCallback((): void => {
        setState(IDLE);
    }, []);
    const mutateAsync: (arg: TArg) => Promise<TData> = useCallback(
        async (arg: TArg): Promise<TData> => {
            setState(PENDING);
            try {
                const data: TData = await runGuardedRequest((): Promise<TData> => execute(arg), { onFreshSuccess, onFreshError });
                setState({ isPending: false, isSuccess: true, isError: false, data, error: null });
                return data;
            } catch (error: unknown) {
                const failure: Error = error instanceof Error ? error : new Error('unknown');
                setState({ isPending: false, isSuccess: false, isError: true, data: undefined, error: failure });
                throw failure;
            }
        },
        [execute, onFreshSuccess, onFreshError]
    );
    const mutate: (arg: TArg) => void = useCallback(
        (arg: TArg): void => {
            void mutateAsync(arg).catch((): void => undefined);
        },
        [mutateAsync]
    );
    return { ...state, mutate, mutateAsync, reset };
}

export function useConnectionsRequest<TData, TArg>(
    execute: (arg: TArg) => Promise<TData>,
    options: { readonly invalidateOnError?: boolean } = {}
): DirectRequestResult<TData, TArg> {
    const queryClient: QueryClient = useQueryClient();
    const invalidate: () => void = useCallback((): void => {
        void invalidateConnections(queryClient);
    }, [queryClient]);
    return useDirectRequest(execute, invalidate, options.invalidateOnError === true ? invalidate : undefined);
}
