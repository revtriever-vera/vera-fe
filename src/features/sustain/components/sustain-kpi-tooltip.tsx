import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { formatFloorPercent, formatWholeMoney, hasSample } from '../lib/sustain-view';
import type { Sustain, SustainCoverage } from '../types';
import { SustainIncomeLine } from './sustain-income-line';

export interface SustainKpiTooltipProps {
    readonly sustain: Sustain;
    readonly coverage: SustainCoverage;
}

export function SustainKpiTooltip({ sustain, coverage }: SustainKpiTooltipProps): ReactElement {
    const { t }: UseTranslationResponse<'sustain', undefined> = useTranslation('sustain');
    const locale: SupportedLocale = useLocale();
    const income: string = formatWholeMoney(sustain.sustainable?.monthlyMinor ?? 0, sustain.currency, locale);
    const expense: string = formatWholeMoney(sustain.spending?.averageMinor ?? 0, sustain.currency, locale);
    return (
        <div className="flex flex-col gap-1.5">
            <span className="font-semibold">{t('title')}</span>
            <span>{t('kpi.tipCoverage', { income, expense })}</span>
            {coverage.fixedBps === null ? null : (
                <span>{t('ready.fixed', { percent: formatFloorPercent(coverage.fixedBps, locale) })}</span>
            )}
            <SustainIncomeLine income={sustain.income} currency={sustain.currency} />
            {hasSample(sustain) ? <span className="text-content-muted">{t('sample')}</span> : null}
            <span className="text-content-muted">{t('kpi.tipAction')}</span>
        </div>
    );
}
