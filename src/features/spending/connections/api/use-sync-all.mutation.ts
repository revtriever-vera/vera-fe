import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import { spendingKeys } from '../../api/spending-keys';
import type { ConnectionsResponse, ConnectionView } from '../../types';
import { canSyncStatus } from '../lib/connection-help';
import { rememberSyncRetries } from '../lib/sync-polling';
import { invalidateConnections } from './invalidate-connections';

export function useSyncAll(): UseMutationResult<{ queued: number }, ApiError, void> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: async (): Promise<{ queued: number }> => unwrap(await apiClient.POST('/spending/connections/sync')),
        onSuccess: async (result: { queued: number }): Promise<void> => {
            if (result.queued > 0) {
                const cached: ConnectionsResponse | undefined = queryClient.getQueryData<ConnectionsResponse>(spendingKeys.connections());
                const syncable: readonly ConnectionView[] = (cached?.connections ?? []).filter((item: ConnectionView): boolean =>
                    canSyncStatus(item.status)
                );
                rememberSyncRetries(queryClient, syncable);
            }
            await invalidateConnections(queryClient);
        }
    });
}
