import { useMutation, useQueryClient, type QueryClient, type UseMutationOptions, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import { spendingKeys } from '../../api/spending-keys';
import type { ConnectionsResponse, ConnectionView } from '../../types';
import { canSyncStatus } from '../lib/connection-help';
import { rememberSyncRetries } from '../lib/sync-polling';
import { invalidateConnections } from './invalidate-connections';

export function useSyncAll(): UseMutationResult<{ queued: number }, ApiError, void, readonly ConnectionView[]> {
    const queryClient: QueryClient = useQueryClient();
    const options: UseMutationOptions<{ queued: number }, ApiError, void, readonly ConnectionView[]> = {
        mutationFn: async (): Promise<{ queued: number }> => unwrap(await apiClient.POST('/spending/connections/sync')),
        onMutate: (): readonly ConnectionView[] => {
            const cached: ConnectionsResponse | undefined = queryClient.getQueryData<ConnectionsResponse>(spendingKeys.connections());
            return (cached?.connections ?? []).filter((item: ConnectionView): boolean => canSyncStatus(item.status));
        },
        onSuccess: async (result: { queued: number }, _vars: unknown, syncable: readonly ConnectionView[]): Promise<void> => {
            if (syncable.length > 0 && result.queued === syncable.length) {
                rememberSyncRetries(queryClient, syncable);
            }
            await invalidateConnections(queryClient);
        }
    };
    return useMutation(options);
}
