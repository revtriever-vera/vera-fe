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

type GuardOptions<TData> = { readonly signal?: AbortSignal; readonly onFreshSuccess?: (data: TData) => Promise<void> | void };

const IDLE: RequestSnapshot<never> = { isPending: false, isSuccess: false, isError: false, data: undefined, error: null };
const PENDING: RequestSnapshot<never> = { isPending: true, isSuccess: false, isError: false, data: undefined, error: null };

export async function runGuardedRequest<TData>(execute: () => Promise<TData>, options: GuardOptions<TData> = {}): Promise<TData> {
    if (!onlineManager.isOnline() || (typeof navigator !== 'undefined' && !navigator.onLine)) {
        throw new TypeError('Failed to fetch');
    }
    const startToken: string | null = tokenStore.get();
    const session: { changed: boolean } = { changed: false };
    const unsubscribe: () => void = tokenStore.subscribe((token: string | null): void => {
        if (token === null || token !== startToken) {
            session.changed = true;
        }
    });
    try {
        const data: TData = await execute();
        if (options.signal?.aborted !== true && !session.changed && options.onFreshSuccess !== undefined) {
            await options.onFreshSuccess(data);
        }
        return data;
    } finally {
        unsubscribe();
    }
}

export function useDirectRequest<TData, TArg>(
    execute: (arg: TArg) => Promise<TData>,
    onFreshSuccess?: (data: TData) => Promise<void> | void
): DirectRequestResult<TData, TArg> {
    const [state, setState] = useState<RequestSnapshot<TData>>(IDLE);
    const reset: () => void = useCallback((): void => {
        setState(IDLE);
    }, []);
    const mutateAsync: (arg: TArg) => Promise<TData> = useCallback(
        async (arg: TArg): Promise<TData> => {
            setState(PENDING);
            try {
                const data: TData = await runGuardedRequest((): Promise<TData> => execute(arg), { onFreshSuccess });
                setState({ isPending: false, isSuccess: true, isError: false, data, error: null });
                return data;
            } catch (error: unknown) {
                const failure: Error = error instanceof Error ? error : new Error('unknown');
                setState({ isPending: false, isSuccess: false, isError: true, data: undefined, error: failure });
                throw failure;
            }
        },
        [execute, onFreshSuccess]
    );
    const mutate: (arg: TArg) => void = useCallback(
        (arg: TArg): void => {
            void mutateAsync(arg).catch((): void => undefined);
        },
        [mutateAsync]
    );
    return { ...state, mutate, mutateAsync, reset };
}

export function useConnectionsRequest<TData, TArg>(execute: (arg: TArg) => Promise<TData>): DirectRequestResult<TData, TArg> {
    const queryClient: QueryClient = useQueryClient();
    const onSuccess: () => void = useCallback((): void => {
        void invalidateConnections(queryClient);
    }, [queryClient]);
    return useDirectRequest(execute, onSuccess);
}
