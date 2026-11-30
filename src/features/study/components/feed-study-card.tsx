import { useId, type ReactElement, type Ref } from 'react';
import { Link } from '@tanstack/react-router';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Badge } from '@/shared/ui/badge';
import { THEME_COVERS, httpsImage, type CoverArt } from '../lib/feed-covers';
import type { LearnFeedStudy } from '../types';
import { FeedCard, FeedMeta } from './feed-card';
import { FeedCover, FeedImage, FeedMedia } from './feed-media';

function StudyMedia({ item }: { readonly item: LearnFeedStudy }): ReactElement {
    const art: CoverArt = THEME_COVERS[item.theme];
    return (
        <FeedMedia>
            <FeedImage
                src={httpsImage(item.imageUrl)}
                className="absolute inset-0 size-full object-cover"
                fallback={<FeedCover tone={art.tone} icon={art.icon} />}
            />
        </FeedMedia>
    );
}

function SuggestionReason({ reason }: { readonly reason: string }): ReactElement {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    return (
        <>
            <Badge tone="accent" className="self-start">
                {t('feed.study.forYou')}
            </Badge>
            <p className="text-sm font-semibold text-pretty text-accent-strong">{reason}</p>
        </>
    );
}

export interface FeedStudyCardProps {
    readonly item: LearnFeedStudy;
    readonly position: number;
    readonly focusRef?: Ref<HTMLElement>;
}

export function FeedStudyCard({ item, position, focusRef }: FeedStudyCardProps): ReactElement {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    const locale: SupportedLocale = useLocale();
    const titleId: string = useId();
    return (
        <FeedCard titleId={titleId} position={position} focusRef={focusRef} media={<StudyMedia item={item} />}>
            {item.suggestion === null ? null : <SuggestionReason reason={item.suggestion.reason} />}
            <FeedMeta>
                <span className="font-semibold">{t(`sources.${item.source}`)}</span>
                <span>{t(`themes.${item.theme}`)}</span>
            </FeedMeta>
            <h2 id={titleId} className="text-base font-bold text-pretty text-content">
                <Link
                    to="/learn/$materialId"
                    params={{ materialId: item.id }}
                    className="underline-offset-2 hover:text-accent-strong hover:underline"
                >
                    {item.title}
                </Link>
            </h2>
            <p className="max-w-prose text-sm text-pretty text-content-muted">{item.summary}</p>
            {item.contentLocale === locale ? null : <p className="text-xs text-content-muted">{t('material.contentInPortuguese')}</p>}
        </FeedCard>
    );
}
