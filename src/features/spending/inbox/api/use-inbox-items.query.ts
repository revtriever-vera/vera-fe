import { useQuery, useQueryClient, type Query, type QueryClient, type UseQueryResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import { INBOX_STATUS, PENDING_STATUSES, type InboxItem, type InboxItemList, type InboxPendingCount } from '../types';
import { inboxKeys } from './inbox-keys';
import type { InboxQueryOptions } from './use-inbox-address.query';

export const READING_POLL_MS: number = 3000;

export function pendingCountOf(list: InboxItemList): InboxPendingCount {
    return { count: list.items.filter((item: InboxItem): boolean => PENDING_STATUSES.has(item.status)).length };
}

export function readingPollInterval(list: InboxItemList | undefined): number | false {
    const reading: boolean = list?.items.some((item: InboxItem): boolean => item.status === INBOX_STATUS.received) ?? false;
    return reading ? READING_POLL_MS : false;
}

export function useInboxItems({ enabled = true }: InboxQueryOptions = {}): UseQueryResult<InboxItemList> {
    const queryClient: QueryClient = useQueryClient();
    return useQuery({
        enabled,
        queryKey: inboxKeys.items(),
        queryFn: async ({ signal }): Promise<InboxItemList> => {
            const list: InboxItemList = unwrap(await apiClient.GET('/spending/inbox/items', { signal }));
            queryClient.setQueryData(inboxKeys.pendingCount(), pendingCountOf(list));
            return list;
        },
        refetchInterval: (query: Query<InboxItemList>): number | false => readingPollInterval(query.state.data)
    });
}
