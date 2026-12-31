import { useCallback, useState } from 'react';
import { onlineManager, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { ConnectionAuthorizationResponse, StartConnectionBody } from '../types';
import { invalidateConnections } from './invalidate-connections';

export interface StartConnectionResult {
    readonly isPending: boolean;
    readonly isSuccess: boolean;
    readonly isError: boolean;
    readonly data: ConnectionAuthorizationResponse | undefined;
    readonly error: Error | null;
    readonly mutate: (body: StartConnectionBody) => void;
    readonly mutateAsync: (body: StartConnectionBody) => Promise<ConnectionAuthorizationResponse>;
    readonly reset: () => void;
}

interface RequestState {
    readonly status: 'idle' | 'pending' | 'success' | 'error';
    readonly data: ConnectionAuthorizationResponse | undefined;
    readonly error: Error | null;
}

const INITIAL_STATE: RequestState = { status: 'idle', data: undefined, error: null };

async function postStartConnection(body: StartConnectionBody): Promise<ConnectionAuthorizationResponse> {
    if (!onlineManager.isOnline() || (typeof navigator !== 'undefined' && !navigator.onLine)) {
        throw new TypeError('Failed to fetch');
    }
    return unwrap(await apiClient.POST('/spending/connections', { body }));
}

export function useStartConnection(): StartConnectionResult {
    const queryClient: QueryClient = useQueryClient();
    const [state, setState] = useState<RequestState>(INITIAL_STATE);

    const reset: () => void = useCallback((): void => {
        setState(INITIAL_STATE);
    }, []);

    const mutateAsync: (body: StartConnectionBody) => Promise<ConnectionAuthorizationResponse> = useCallback(
        async (body: StartConnectionBody): Promise<ConnectionAuthorizationResponse> => {
            setState({ status: 'pending', data: undefined, error: null });
            try {
                const data: ConnectionAuthorizationResponse = await postStartConnection(body);
                void invalidateConnections(queryClient);
                setState({ status: 'success', data, error: null });
                return data;
            } catch (error: unknown) {
                const failure: Error = error instanceof Error ? error : new Error('unknown');
                setState({ status: 'error', data: undefined, error: failure });
                throw failure;
            }
        },
        [queryClient]
    );

    const mutate: (body: StartConnectionBody) => void = useCallback(
        (body: StartConnectionBody): void => {
            void mutateAsync(body).catch((): void => undefined);
        },
        [mutateAsync]
    );

    return {
        isPending: state.status === 'pending',
        isSuccess: state.status === 'success',
        isError: state.status === 'error',
        data: state.data,
        error: state.error,
        mutate,
        mutateAsync,
        reset
    };
}
