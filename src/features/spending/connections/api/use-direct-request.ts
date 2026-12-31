import { useCallback, useState } from 'react';
import { onlineManager } from '@tanstack/react-query';
import { tokenStore } from '@/shared/lib/api/token-store';

export interface DirectRequestResult<TData, TArg> {
    readonly isPending: boolean;
    readonly isSuccess: boolean;
    readonly isError: boolean;
    readonly data: TData | undefined;
    readonly error: Error | null;
    readonly mutate: (arg: TArg) => void;
    readonly mutateAsync: (arg: TArg) => Promise<TData>;
    readonly reset: () => void;
}

type State<TData> = {
    readonly status: 'idle' | 'pending' | 'success' | 'error';
    readonly data: TData | undefined;
    readonly error: Error | null;
};
type GuardOptions<TData> = { readonly signal?: AbortSignal; readonly onFreshSuccess?: (data: TData) => Promise<void> | void };

const IDLE: State<never> = { status: 'idle', data: undefined, error: null };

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

function toResult<TData, TArg>(
    state: State<TData>,
    mutate: (arg: TArg) => void,
    mutateAsync: (arg: TArg) => Promise<TData>,
    reset: () => void
): DirectRequestResult<TData, TArg> {
    const { status, data, error } = state;
    return {
        isPending: status === 'pending',
        isSuccess: status === 'success',
        isError: status === 'error',
        data,
        error,
        mutate,
        mutateAsync,
        reset
    };
}

export function useDirectRequest<TData, TArg>(
    execute: (arg: TArg) => Promise<TData>,
    onFreshSuccess?: (data: TData) => Promise<void> | void
): DirectRequestResult<TData, TArg> {
    const [state, setState] = useState<State<TData>>(IDLE);
    const reset: () => void = useCallback((): void => {
        setState(IDLE);
    }, []);
    const mutateAsync: (arg: TArg) => Promise<TData> = useCallback(
        async (arg: TArg): Promise<TData> => {
            setState({ status: 'pending', data: undefined, error: null });
            try {
                const data: TData = await runGuardedRequest((): Promise<TData> => execute(arg), { onFreshSuccess });
                setState({ status: 'success', data, error: null });
                return data;
            } catch (error: unknown) {
                const failure: Error = error instanceof Error ? error : new Error('unknown');
                setState({ status: 'error', data: undefined, error: failure });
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
    return toResult(state, mutate, mutateAsync, reset);
}
