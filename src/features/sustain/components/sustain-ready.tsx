import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { formatFloorPercent, formatWholeMoney } from '../lib/sustain-view';
import type { Sustain, SustainCoverage } from '../types';
import { SustainIncomeLine } from './sustain-income-line';

export interface SustainReadyProps {
    readonly sustain: Sustain;
    readonly coverage: SustainCoverage;
}

export function SustainReady({ sustain, coverage }: SustainReadyProps): ReactElement {
    const { t }: UseTranslationResponse<'sustain', undefined> = useTranslation('sustain');
    const locale: SupportedLocale = useLocale();
    const income: string = formatWholeMoney(sustain.sustainable?.monthlyMinor ?? 0, sustain.currency, locale);
    const expense: string = formatWholeMoney(sustain.spending?.averageMinor ?? 0, sustain.currency, locale);
    return (
        <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
                <p className="numeric text-xl font-extrabold tracking-tight text-balance">
                    {t('ready.headline', { percent: formatFloorPercent(coverage.totalBps, locale) })}
                </p>
                <p className="numeric text-sm text-content-muted">{t('ready.detail', { income, expense })}</p>
            </div>
            {coverage.fixedBps === null ? null : (
                <p className="numeric text-sm text-content">
                    {t('ready.fixed', { percent: formatFloorPercent(coverage.fixedBps, locale) })}
                </p>
            )}
            <SustainIncomeLine income={sustain.income} currency={sustain.currency} />
        </div>
    );
}
