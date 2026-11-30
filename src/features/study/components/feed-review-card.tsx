import { useId, type ReactElement, type Ref } from 'react';
import { Link } from '@tanstack/react-router';
import { CalendarCheck } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatIsoDate, formatMonthName } from '@/shared/lib/format/date';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Badge } from '@/shared/ui/badge';
import { monthTone } from '../lib/feed-covers';
import { reviewHeadline, reviewSustainLine } from '../lib/review-headline';
import type { LearnFeedReview } from '../types';
import { FeedCard, FeedMeta } from './feed-card';
import { FeedCover, FeedMedia } from './feed-media';

function ReviewMedia({ month }: { readonly month: string }): ReactElement {
    const locale: SupportedLocale = useLocale();
    return (
        <FeedMedia>
            <FeedCover tone={monthTone(month)} icon={CalendarCheck}>
                <span className="text-lg font-extrabold text-content first-letter:uppercase">{formatMonthName(month, locale)}</span>
                <span className="numeric text-xs font-semibold text-content-muted">{month.slice(0, 4)}</span>
            </FeedCover>
        </FeedMedia>
    );
}

function SustainLine({ item }: { readonly item: LearnFeedReview }): ReactElement | null {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    const locale: SupportedLocale = useLocale();
    const line: string | null = reviewSustainLine(t, item, locale);
    if (line === null) {
        return null;
    }
    return <p className="max-w-prose text-sm text-pretty text-content-muted">{line}</p>;
}

export interface FeedReviewCardProps {
    readonly item: LearnFeedReview;
    readonly position: number;
    readonly focusRef?: Ref<HTMLElement>;
}

export function FeedReviewCard({ item, position, focusRef }: FeedReviewCardProps): ReactElement {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    const locale: SupportedLocale = useLocale();
    const titleId: string = useId();
    return (
        <FeedCard titleId={titleId} position={position} focusRef={focusRef} media={<ReviewMedia month={item.month} />}>
            <FeedMeta>
                <Badge tone="accent">{t('feed.review.badge')}</Badge>
                <time dateTime={item.date} className="numeric">
                    {formatIsoDate(item.date, locale)}
                </time>
            </FeedMeta>
            <h2 id={titleId} className="text-base font-bold text-pretty text-content">
                <Link
                    to="/learn/review/$month"
                    params={{ month: item.month }}
                    className="underline-offset-2 hover:text-accent-strong hover:underline"
                >
                    {t('feed.review.title', { month: formatMonthName(item.month, locale) })}
                </Link>
            </h2>
            <p className="max-w-prose text-sm text-pretty text-content">{reviewHeadline(t, item, locale)}</p>
            <SustainLine item={item} />
        </FeedCard>
    );
}
