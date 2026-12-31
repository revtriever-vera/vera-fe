import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import { invalidateSpending } from '../../api/invalidate-spending';
import { classifyConnectionPhase } from '../lib/bank-return-state';
import type { ConnectionCheckResponse } from '../types';
import { invalidateConnections } from './invalidate-connections';

export function useCheckConnection(): UseMutationResult<ConnectionCheckResponse, ApiError, string> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id: string): Promise<ConnectionCheckResponse> =>
            unwrap(await apiClient.POST('/spending/connections/{id}/check', { params: { path: { id } } })),
        onSuccess: async (result: ConnectionCheckResponse): Promise<void> => {
            await invalidateConnections(queryClient);
            if (classifyConnectionPhase(result.connection) === 'ready') {
                await invalidateSpending(queryClient);
            }
        }
    });
}
