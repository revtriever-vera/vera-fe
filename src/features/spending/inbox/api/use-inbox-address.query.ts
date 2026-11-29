import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { InboxAddress } from '../types';
import { inboxKeys } from './inbox-keys';

export interface InboxQueryOptions {
    readonly enabled?: boolean;
}

export function useInboxAddress({ enabled = true }: InboxQueryOptions = {}): UseQueryResult<InboxAddress> {
    return useQuery({
        enabled,
        queryKey: inboxKeys.address(),
        queryFn: async ({ signal }): Promise<InboxAddress> => unwrap(await apiClient.GET('/spending/inbox/address', { signal })),
        retry: false
    });
}
