import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import { markSyncRequested } from '../lib/sync-polling';
import { invalidateConnections } from './invalidate-connections';
import { runGuardedRequest } from './use-direct-request';

export function useSyncConnection(): UseMutationResult<{ queued: boolean }, ApiError, string> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string): Promise<{ queued: boolean }> =>
            runGuardedRequest(
                async (): Promise<{ queued: boolean }> =>
                    unwrap(await apiClient.POST('/spending/connections/{id}/sync', { params: { path: { id } } })),
                {
                    onFreshSuccess: async (result: { queued: boolean }): Promise<void> => {
                        if (result.queued) {
                            markSyncRequested(queryClient);
                        }
                        await invalidateConnections(queryClient);
                    }
                }
            )
    });
}
