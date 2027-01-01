import { useMutation, useQueryClient, type QueryClient, type UseMutationOptions, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import { apiClient, unwrapEmpty } from '@/shared/lib/api/client';
import { invalidateSpending } from '../../api/invalidate-spending';
import type { RemoveConnectionInput } from '../types';
import { invalidateConnections } from './invalidate-connections';

export function useRemoveConnection(onRemoved?: (id: string) => void): UseMutationResult<void, ApiError, RemoveConnectionInput> {
    const queryClient: QueryClient = useQueryClient();
    const options: UseMutationOptions<void, ApiError, RemoveConnectionInput> = {
        mutationFn: async ({ id, purgeTransactions }: RemoveConnectionInput): Promise<void> => {
            unwrapEmpty(
                await apiClient.DELETE('/spending/connections/{id}', {
                    params: { path: { id }, query: { purgeTransactions: purgeTransactions ? 'true' : 'false' } }
                })
            );
        },
        onSuccess: async (_data: unknown, { id }: RemoveConnectionInput): Promise<void> => {
            onRemoved?.(id);
            await Promise.all([invalidateConnections(queryClient), invalidateSpending(queryClient)]);
        }
    };
    return useMutation(options);
}
