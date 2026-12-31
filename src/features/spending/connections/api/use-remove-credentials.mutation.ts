import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import { invalidateSpending } from '../../api/invalidate-spending';
import type { RemoveOptions } from '../types';
import { invalidateConnections } from './invalidate-connections';
import { legacyPluggyRequest } from './legacy-pluggy-request';

export function useRemoveCredentials(): UseMutationResult<void, ApiError, RemoveOptions> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ purgeTransactions }: RemoveOptions): Promise<void> => {
            const purge: string = purgeTransactions ? 'true' : 'false';
            await legacyPluggyRequest<undefined>(`/spending/connections/credentials?purgeTransactions=${purge}`, { method: 'DELETE' });
        },
        onSuccess: async (): Promise<void> => {
            await Promise.all([invalidateConnections(queryClient), invalidateSpending(queryClient)]);
        }
    });
}
