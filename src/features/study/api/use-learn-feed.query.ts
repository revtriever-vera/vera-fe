import { useInfiniteQuery, type InfiniteData, type UseInfiniteQueryResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { LEARN_FEED_PAGE_SIZE, type LearnFeedResponse, type LearnFeedSearch } from '../types';
import { studyKeys } from './study-keys';

export type LearnFeedQuery = UseInfiniteQueryResult<InfiniteData<LearnFeedResponse, string | null>>;

export function useLearnFeed(search: LearnFeedSearch): LearnFeedQuery {
    const locale: SupportedLocale = useLocale();
    return useInfiniteQuery({
        queryKey: studyKeys.feed(locale, search),
        initialPageParam: null,
        getNextPageParam: (last: LearnFeedResponse): string | null => last.nextCursor,
        queryFn: async ({ signal, pageParam }: { signal: AbortSignal; pageParam: string | null }): Promise<LearnFeedResponse> =>
            unwrap(
                await apiClient.GET('/learn/feed', {
                    params: {
                        query: {
                            limit: LEARN_FEED_PAGE_SIZE,
                            ...(pageParam === null ? {} : { cursor: pageParam }),
                            ...(search.q === undefined ? {} : { q: search.q }),
                            ...(search.filter === undefined ? {} : { filter: search.filter }),
                            ...(search.holder === undefined ? {} : { holder: search.holder })
                        }
                    },
                    signal
                })
            )
    });
}
