import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { isEstimated } from '../lib/evolution-series';
import type { EvolutionFormat } from '../lib/use-evolution-format';
import type { EvolutionPoint } from '../types';
import { EstimatedBadge } from './estimated-badge';

export interface PointReadoutProps {
    readonly point: EvolutionPoint;
    readonly format: EvolutionFormat;
}

function Figure({ label, value, note }: { readonly label: string; readonly value: string; readonly note?: string }): ReactElement {
    return (
        <div className="flex min-w-0 flex-col">
            <dt className="text-xs text-content-muted">{label}</dt>
            <dd className="numeric text-sm font-semibold text-content">{value}</dd>
            {note === undefined ? null : <dd className="text-xs text-content-muted">{note}</dd>}
        </div>
    );
}

function QualityLine({ point }: { readonly point: EvolutionPoint }): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const missing: number = point.quality.missingCount;
    if (!isEstimated(point) && missing === 0) {
        return null;
    }
    return (
        <div className="flex flex-wrap items-center gap-2">
            {isEstimated(point) ? <EstimatedBadge shareBps={point.quality.estimatedShareBps} /> : null}
            {missing > 0 ? <span className="text-xs text-content-muted">{t('point.missing', { count: missing })}</span> : null}
        </div>
    );
}

export function PointReadout({ point, format }: PointReadoutProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const income: string | undefined = point.incomeMinor > 0 ? t('point.income', { income: format.money(point.incomeMinor) }) : undefined;
    return (
        <div className="flex flex-col gap-2 rounded-control bg-surface-muted px-3 py-2">
            <p className="text-xs font-semibold text-content">{format.pointLabel(point)}</p>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3">
                <Figure label={t('point.value')} value={format.money(point.totalMinor)} />
                <Figure label={t('point.contribution')} value={format.money(point.contributionMinor)} />
                <Figure label={t('point.appreciation')} value={format.money(point.appreciationMinor)} note={income} />
            </dl>
            <QualityLine point={point} />
        </div>
    );
}
