import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import { spendingKeys } from '../../api/spending-keys';
import type { ConnectionsResponse, ConnectionView } from '../../types';
import { rememberSyncRetry } from '../lib/sync-polling';
import { invalidateConnections } from './invalidate-connections';

export function useSyncConnection(): UseMutationResult<{ queued: boolean }, ApiError, string> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id: string): Promise<{ queued: boolean }> =>
            unwrap(await apiClient.POST('/spending/connections/{id}/sync', { params: { path: { id } } })),
        onSuccess: async (_data: { queued: boolean }, id: string): Promise<void> => {
            const cached: ConnectionsResponse | undefined = queryClient.getQueryData<ConnectionsResponse>(spendingKeys.connections());
            rememberSyncRetry(queryClient, cached?.connections.find((item: ConnectionView): boolean => item.id === id) ?? null);
            await invalidateConnections(queryClient);
        }
    });
}
