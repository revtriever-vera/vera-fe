import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { InboxSettings } from '../types';
import { inboxKeys } from './inbox-keys';

export function useInboxSettings(): UseQueryResult<InboxSettings> {
    return useQuery({
        queryKey: inboxKeys.settings(),
        queryFn: async ({ signal }): Promise<InboxSettings> => unwrap(await apiClient.GET('/spending/inbox/settings', { signal }))
    });
}
