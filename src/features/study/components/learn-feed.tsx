import type { ReactElement } from 'react';
import { useLearnFeed, type LearnFeedQuery } from '../api/use-learn-feed.query';
import type { LearnFeedItem, LearnFeedResponse, LearnFeedSearch } from '../types';
import { LearnFeedList } from './learn-feed-list';
import { LearnFeedEmpty, LearnFeedFailure, LearnFeedLoading } from './learn-feed-states';

export interface LearnFeedProps {
    readonly search: LearnFeedSearch;
    readonly onClearSearch?: () => void;
}

export function LearnFeed({ search, onClearSearch }: LearnFeedProps): ReactElement {
    const query: LearnFeedQuery = useLearnFeed(search);
    if (query.data === undefined) {
        return query.error === null ? (
            <LearnFeedLoading />
        ) : (
            <LearnFeedFailure
                error={query.error}
                onRetry={(): void => {
                    void query.refetch();
                }}
            />
        );
    }
    const items: readonly LearnFeedItem[] = query.data.pages.flatMap((page: LearnFeedResponse): LearnFeedItem[] => page.items);
    if (items.length === 0) {
        return <LearnFeedEmpty search={search} onClearSearch={onClearSearch} />;
    }
    return <LearnFeedList items={items} query={query} />;
}
