import { useId, type ReactElement, type Ref } from 'react';
import { ExternalLink } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatIsoDate } from '@/shared/lib/format/date';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { safeDocumentUrl } from '@/shared/lib/safe-document-url';
import { Badge } from '@/shared/ui/badge';
import { buttonVariants } from '@/shared/ui/button';
import { KIND_COVERS, httpsImage, monogramOf, type CoverArt } from '../lib/feed-covers';
import type { LearnFeedDocument } from '../types';
import { FeedCard, FeedMeta } from './feed-card';
import { FeedCover, FeedImage, FeedMedia } from './feed-media';

function Monogram({ symbol }: { readonly symbol: string }): ReactElement {
    return <span className="text-base font-extrabold tracking-[0.02em] text-content">{monogramOf(symbol)}</span>;
}

function DocumentMedia({ item }: { readonly item: LearnFeedDocument }): ReactElement {
    const art: CoverArt = KIND_COVERS[item.kind ?? 'other'];
    return (
        <FeedMedia>
            <FeedCover tone={art.tone}>
                <span className="grid size-16 place-items-center overflow-hidden rounded-2xl bg-surface p-2 shadow-card">
                    <FeedImage
                        src={httpsImage(item.logoUrl)}
                        className="size-full object-contain"
                        fallback={<Monogram symbol={item.symbol} />}
                    />
                </span>
            </FeedCover>
        </FeedMedia>
    );
}

function DocumentLink({ item, titleId }: { readonly item: LearnFeedDocument; readonly titleId: string }): ReactElement | null {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    const href: string | null = safeDocumentUrl(item.documentUrl);
    if (href === null) {
        return null;
    }
    const label: string = t('feed.document.open', { symbol: item.symbol });
    return (
        <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t('material.newTab', { label })}
            aria-describedby={titleId}
            className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'mt-1 self-start')}
        >
            {label}
            <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
        </a>
    );
}

export interface FeedDocumentCardProps {
    readonly item: LearnFeedDocument;
    readonly position: number;
    readonly focusRef?: Ref<HTMLElement>;
}

export function FeedDocumentCard({ item, position, focusRef }: FeedDocumentCardProps): ReactElement {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    const locale: SupportedLocale = useLocale();
    const titleId: string = useId();
    return (
        <FeedCard titleId={titleId} position={position} focusRef={focusRef} media={<DocumentMedia item={item} />}>
            <FeedMeta>
                <span className="font-semibold text-content">{item.symbol}</span>
                <Badge>{t(`feed.kinds.${item.kind ?? 'other'}`)}</Badge>
                <time dateTime={item.date} className="numeric">
                    {formatIsoDate(item.date, locale)}
                </time>
            </FeedMeta>
            <h2 id={titleId} className="text-base font-bold text-pretty break-words text-content">
                {item.title}
            </h2>
            <p className={cn('max-w-prose text-sm text-pretty break-words', item.summaryAvailable ? 'text-content' : 'text-content-muted')}>
                {item.summaryAvailable ? item.summary : t('feed.document.unavailable')}
            </p>
            {item.weightLine === null ? null : <p className="text-xs text-content-muted">{item.weightLine}</p>}
            <DocumentLink item={item} titleId={titleId} />
        </FeedCard>
    );
}
