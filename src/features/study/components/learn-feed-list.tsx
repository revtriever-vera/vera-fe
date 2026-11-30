import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { InfiniteListFooter } from '@/shared/ui/infinite-list-footer';
import type { LearnFeedQuery } from '../api/use-learn-feed.query';
import { focusOnMount, useFocusNewItem, type FocusNewItem } from '../lib/use-focus-new-item';
import type { LearnFeedItem as FeedItem } from '../types';
import { LearnFeedItem } from './learn-feed-item';

export interface LearnFeedListProps {
    readonly items: readonly FeedItem[];
    readonly query: LearnFeedQuery;
}

export function LearnFeedList({ items, query }: LearnFeedListProps): ReactElement {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    const focus: FocusNewItem = useFocusNewItem(items.length, (): void => {
        void query.fetchNextPage();
    });
    return (
        <div className="flex flex-col gap-4">
            <div role="feed" aria-label={t('feed.label')} aria-busy={query.isFetchingNextPage} className="flex flex-col gap-4">
                {items.map((item: FeedItem, index: number): ReactElement => (
                    <LearnFeedItem
                        key={`${item.type}:${item.id}`}
                        item={item}
                        position={index + 1}
                        focusRef={index === focus.focusIndex ? focusOnMount : undefined}
                    />
                ))}
            </div>
            <InfiniteListFooter
                itemCount={items.length}
                hasMore={query.hasNextPage}
                isLoadingMore={query.isFetchingNextPage}
                isError={query.isFetchNextPageError}
                onLoadMore={focus.onLoadMore}
            />
        </div>
    );
}
