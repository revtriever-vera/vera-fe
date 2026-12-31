import { useCallback } from 'react';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { ConnectionAuthorizationResponse, StartConnectionBody } from '../types';
import { invalidateConnections } from './invalidate-connections';
import { useDirectRequest, type DirectRequestResult } from './use-direct-request';

export type StartConnectionResult = DirectRequestResult<ConnectionAuthorizationResponse, StartConnectionBody>;

async function postStartConnection(body: StartConnectionBody): Promise<ConnectionAuthorizationResponse> {
    return unwrap(await apiClient.POST('/spending/connections', { body }));
}

export function useStartConnection(): StartConnectionResult {
    const queryClient: QueryClient = useQueryClient();
    const onSuccess: () => void = useCallback((): void => {
        void invalidateConnections(queryClient);
    }, [queryClient]);
    return useDirectRequest(postStartConnection, onSuccess);
}
