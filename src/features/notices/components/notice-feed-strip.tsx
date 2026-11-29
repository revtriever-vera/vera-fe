import { useState, type ReactElement } from 'react';
import { MessageCircle } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { useMarkNoticeFeedSeen } from '../api/use-mark-notice-feed-seen.mutation';
import { useNoticeFeed } from '../api/use-notice-feed.query';
import { latestUnseen } from '../lib/notice-feed';
import { useNoticeFeedback, type NoticeFeedback } from '../lib/use-notice-feedback';
import type { NoticeFeed, NoticeFeedItem } from '../types';
import { NoticeFeedList } from './notice-feed-list';
import { NoticeFeedText } from './notice-feed-text';

interface StripActionsProps {
    readonly feed: NoticeFeed;
    readonly onOpenList: () => void;
}

function StripActions({ feed, onOpenList }: StripActionsProps): ReactElement {
    const { t }: UseTranslationResponse<'notices', undefined> = useTranslation('notices');
    const markSeen: ReturnType<typeof useMarkNoticeFeedSeen> = useMarkNoticeFeedSeen();
    const feedback: NoticeFeedback = useNoticeFeedback();
    return (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
            {feed.unseen > 1 ? (
                <Button variant="ghost" size="sm" onClick={onOpenList}>
                    {t('feed.seeAll', { count: feed.unseen })}
                </Button>
            ) : null}
            <Button
                variant="secondary"
                size="sm"
                loading={markSeen.isPending}
                onClick={(): void => {
                    markSeen.mutate(undefined, {
                        onSuccess: (): void => {
                            feedback.done(t('feed.marked'));
                        },
                        onError: feedback.failed
                    });
                }}
            >
                {t('feed.markSeen')}
            </Button>
        </div>
    );
}

export function NoticeFeedStrip(): ReactElement | null {
    const { t }: UseTranslationResponse<'notices', undefined> = useTranslation('notices');
    const feed: ReturnType<typeof useNoticeFeed> = useNoticeFeed();
    const [listOpen, setListOpen] = useState<boolean>(false);
    const latest: NoticeFeedItem | null = latestUnseen(feed.data);
    if (feed.data === undefined || latest === null) {
        return null;
    }
    const close = (): void => {
        setListOpen(false);
    };
    return (
        <section
            aria-label={t('feed.label')}
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border bg-surface px-page-x py-2.5"
        >
            <p className="flex min-w-0 flex-1 basis-60 items-start gap-2 text-sm">
                <MessageCircle className="mt-0.5 size-4 shrink-0 text-content-muted" aria-hidden="true" />
                <NoticeFeedText item={latest} className="min-w-0 text-pretty" />
            </p>
            <StripActions
                feed={feed.data}
                onOpenList={(): void => {
                    setListOpen(true);
                }}
            />
            {listOpen ? <NoticeFeedList items={feed.data.items} onClose={close} /> : null}
        </section>
    );
}
