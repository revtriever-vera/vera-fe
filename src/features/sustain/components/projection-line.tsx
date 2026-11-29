import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { cn } from '@/shared/lib/cn';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { contributionMinor, contributionSource, headlineKey } from '../lib/projection-view';
import { formatWholeMoney } from '../lib/sustain-view';
import type { ProjectionDraft } from '../lib/use-projection-draft';
import type { SustainContributionSource } from '../types';
import { ContributionEditor } from './contribution-editor';

export interface ProjectionLineProps {
    readonly draft: ProjectionDraft;
    readonly currency: string;
}

type SourceKey = SustainContributionSource | 'simulatedReadOnly';

function sourceKey(source: SustainContributionSource, canEdit: boolean): SourceKey {
    return source === 'simulated' && !canEdit ? 'simulatedReadOnly' : source;
}

function ProjectionHeadline({ draft, currency }: ProjectionLineProps): ReactElement {
    const { t }: UseTranslationResponse<'sustain', undefined> = useTranslation('sustain');
    const locale: SupportedLocale = useLocale();
    const { canEdit } = useRole();
    const { shown }: ProjectionDraft = draft;
    const amount: string = formatWholeMoney(contributionMinor(shown), currency, locale);
    return (
        <div aria-live="polite" aria-busy={draft.pending} className="flex flex-col gap-1">
            <p className={cn('text-base font-semibold text-pretty transition-opacity', draft.pending && 'opacity-60')}>
                {t(headlineKey(shown), { amount, year: String(shown.year ?? ''), years: shown.horizonYears })}
            </p>
            {shown.state === 'already' || contributionSource(shown) === 'none' ? null : (
                <p className="text-sm text-content-muted">{t(`projection.source.${sourceKey(contributionSource(shown), canEdit)}`)}</p>
            )}
            {draft.failed ? <p className="text-2xs text-content-muted">{t('projection.failed')}</p> : null}
        </div>
    );
}

export function ProjectionLine({ draft, currency }: ProjectionLineProps): ReactElement {
    const { t }: UseTranslationResponse<'sustain', undefined> = useTranslation('sustain');
    return (
        <div className="flex flex-col gap-3">
            <ProjectionHeadline draft={draft} currency={currency} />
            {draft.base.state === 'already' ? null : <ContributionEditor draft={draft} currency={currency} />}
            <p className="text-xs text-content-muted">{t('projection.disclaimer')}</p>
        </div>
    );
}
