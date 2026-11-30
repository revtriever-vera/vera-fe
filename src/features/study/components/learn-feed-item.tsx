import type { ReactElement, Ref } from 'react';
import type { LearnFeedItem as FeedItem } from '../types';
import { FeedDocumentCard } from './feed-document-card';
import { FeedReviewCard } from './feed-review-card';
import { FeedStudyCard } from './feed-study-card';

export interface LearnFeedItemProps {
    readonly item: FeedItem;
    readonly position: number;
    readonly focusRef?: Ref<HTMLElement>;
}

export function LearnFeedItem({ item, position, focusRef }: LearnFeedItemProps): ReactElement {
    if (item.type === 'document') {
        return <FeedDocumentCard item={item} position={position} focusRef={focusRef} />;
    }
    if (item.type === 'study') {
        return <FeedStudyCard item={item} position={position} focusRef={focusRef} />;
    }
    return <FeedReviewCard item={item} position={position} focusRef={focusRef} />;
}
