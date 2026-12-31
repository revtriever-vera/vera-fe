import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { ConnectionAuthorizationResponse } from '../types';
import { useConnectionsRequest, type DirectRequestResult } from './use-direct-request';

export type ReauthorizeConnectionResult = DirectRequestResult<ConnectionAuthorizationResponse, string>;

async function postReauthorizeConnection(id: string): Promise<ConnectionAuthorizationResponse> {
    return unwrap(await apiClient.POST('/spending/connections/{id}/reauthorize', { params: { path: { id } } }));
}

export function useReauthorizeConnection(): ReauthorizeConnectionResult {
    return useConnectionsRequest(postReauthorizeConnection);
}
