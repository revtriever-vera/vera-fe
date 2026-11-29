import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { NoticeFeed } from '../types';
import { noticesKeys } from './notices-keys';

const FEED_STALE_MS: number = 5 * 60 * 1000;

export function useNoticeFeed(): UseQueryResult<NoticeFeed> {
    return useQuery({
        queryKey: noticesKeys.feed(),
        queryFn: async ({ signal }): Promise<NoticeFeed> => unwrap(await apiClient.GET('/notifications/feed', { signal })),
        staleTime: FEED_STALE_MS
    });
}
