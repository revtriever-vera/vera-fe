import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import { markSyncRequested } from '../lib/sync-polling';
import { invalidateConnections } from './invalidate-connections';
import { runGuardedRequest } from './use-direct-request';

export function useSyncAll(): UseMutationResult<{ queued: number }, ApiError, void> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: (): Promise<{ queued: number }> =>
            runGuardedRequest(async (): Promise<{ queued: number }> => unwrap(await apiClient.POST('/spending/connections/sync')), {
                onFreshSuccess: async (result: { queued: number }): Promise<void> => {
                    if (result.queued > 0) {
                        markSyncRequested(queryClient);
                    }
                    await invalidateConnections(queryClient);
                }
            })
    });
}
