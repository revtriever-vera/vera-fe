import type { NoticeFeed, NoticeFeedItem } from '../types';

export function latestUnseen(feed: NoticeFeed | undefined): NoticeFeedItem | null {
    if (feed === undefined || feed.unseen === 0) {
        return null;
    }
    return feed.items.find((item: NoticeFeedItem): boolean => !item.seen) ?? null;
}

export function internalPath(path: string): string | null {
    return path.startsWith('/') && !path.startsWith('//') ? path : null;
}
