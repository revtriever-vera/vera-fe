import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { ConnectResult, ConnectResultBody } from '../types';
import { invalidateConnections } from './invalidate-connections';

export function useConnectResult(): UseMutationResult<ConnectResult, ApiError, ConnectResultBody> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: async (body: ConnectResultBody): Promise<ConnectResult> =>
            unwrap(await apiClient.POST('/spending/connections/connect-result', { body })),
        onSuccess: async (): Promise<void> => {
            await invalidateConnections(queryClient);
        }
    });
}
