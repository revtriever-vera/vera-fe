import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { InboxSenderList } from '../types';
import { inboxKeys } from './inbox-keys';

export function useInboxSenders(): UseQueryResult<InboxSenderList> {
    return useQuery({
        queryKey: inboxKeys.senders(),
        queryFn: async ({ signal }): Promise<InboxSenderList> => unwrap(await apiClient.GET('/spending/inbox/senders', { signal }))
    });
}
