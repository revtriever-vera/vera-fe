import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { ConnectionAuthorizationResponse, StartConnectionBody } from '../types';
import { useConnectionsRequest, type DirectRequestResult } from './use-direct-request';

export type StartConnectionResult = DirectRequestResult<ConnectionAuthorizationResponse, StartConnectionBody>;

async function postStartConnection(body: StartConnectionBody): Promise<ConnectionAuthorizationResponse> {
    return unwrap(await apiClient.POST('/spending/connections', { body }));
}

export function useStartConnection(): StartConnectionResult {
    return useConnectionsRequest(postStartConnection, { invalidateOnError: true });
}
