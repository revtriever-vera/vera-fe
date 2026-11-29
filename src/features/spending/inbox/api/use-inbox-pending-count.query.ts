import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { InboxPendingCount } from '../types';
import { inboxKeys } from './inbox-keys';
import type { InboxQueryOptions } from './use-inbox-address.query';

export function useInboxPendingCount({ enabled = true }: InboxQueryOptions = {}): UseQueryResult<InboxPendingCount> {
    return useQuery({
        enabled,
        queryKey: inboxKeys.pendingCount(),
        queryFn: async ({ signal }): Promise<InboxPendingCount> =>
            unwrap(await apiClient.GET('/spending/inbox/items/pending-count', { signal }))
    });
}
