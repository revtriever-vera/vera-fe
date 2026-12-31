import { useCallback } from 'react';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { ConnectionAuthorizationResponse } from '../types';
import { invalidateConnections } from './invalidate-connections';
import { useDirectRequest, type DirectRequestResult } from './use-direct-request';

export type ReauthorizeConnectionResult = DirectRequestResult<ConnectionAuthorizationResponse, string>;

async function postReauthorizeConnection(id: string): Promise<ConnectionAuthorizationResponse> {
    return unwrap(await apiClient.POST('/spending/connections/{id}/reauthorize', { params: { path: { id } } }));
}

export function useReauthorizeConnection(): ReauthorizeConnectionResult {
    const queryClient: QueryClient = useQueryClient();
    const onSuccess: () => void = useCallback((): void => {
        void invalidateConnections(queryClient);
    }, [queryClient]);
    return useDirectRequest(postReauthorizeConnection, onSuccess);
}
