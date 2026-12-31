import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import type { ConnectResult, ConnectResultBody } from '../types';
import { invalidateConnections } from './invalidate-connections';
import { legacyPluggyRequest } from './legacy-pluggy-request';

export function useConnectResult(): UseMutationResult<ConnectResult, ApiError, ConnectResultBody> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: async (body: ConnectResultBody): Promise<ConnectResult> =>
            legacyPluggyRequest<ConnectResult>('/spending/connections/connect-result', { method: 'POST', body }),
        onSuccess: async (): Promise<void> => {
            await invalidateConnections(queryClient);
        }
    });
}
