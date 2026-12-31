import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import { spendingKeys } from '../../api/spending-keys';
import type { ConnectionsResponse, ConnectionView } from '../../types';
import { rememberSyncRetries } from '../lib/sync-polling';
import { invalidateConnections } from './invalidate-connections';

export type SyncConnectionTarget = string | ConnectionView;

export function useSyncConnection(): UseMutationResult<{ queued: boolean }, ApiError, SyncConnectionTarget, ConnectionView | undefined> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: async (target: SyncConnectionTarget): Promise<{ queued: boolean }> => {
            const id: string = typeof target === 'string' ? target : target.id;
            return unwrap(await apiClient.POST('/spending/connections/{id}/sync', { params: { path: { id } } }));
        },
        onMutate: (target: SyncConnectionTarget): ConnectionView | undefined => {
            if (typeof target !== 'string') {
                return target;
            }
            const cached: ConnectionsResponse | undefined = queryClient.getQueryData<ConnectionsResponse>(spendingKeys.connections());
            return cached?.connections.find((item: ConnectionView): boolean => item.id === target);
        },
        onSuccess: async (
            _data: { queued: boolean },
            _target: SyncConnectionTarget,
            snapshot: ConnectionView | undefined
        ): Promise<void> => {
            if (snapshot !== undefined) {
                rememberSyncRetries(queryClient, [snapshot]);
            }
            await invalidateConnections(queryClient);
        }
    });
}
