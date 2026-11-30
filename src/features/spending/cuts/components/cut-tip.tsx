import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { formatRateBps } from '../../lib/format-bps';
import { formatMonthName } from '../../lib/format-month';
import type { CutSuggestion, CutsResponse } from '../../types';
import { belowAverageMinor, cutReason, cutTrend, hasVisibleCut, MIN_VISIBLE_CUT_MINOR, riseBps, type CutReason } from '../lib/cut-rows';
import { formatWhole } from '../lib/format-reais';

export interface CutTipProps {
    readonly suggestion: CutSuggestion;
    readonly cuts: CutsResponse;
    readonly name: string;
}

function TipLine({ label, value }: { readonly label: string; readonly value: string }): ReactElement {
    return (
        <li className="flex items-baseline justify-between gap-4">
            <span className="text-content-muted">{label}</span>
            <span className="numeric font-semibold">{value}</span>
        </li>
    );
}

function useTrendText(suggestion: CutSuggestion): string {
    const { t }: UseTranslationResponse<'spendingCuts', undefined> = useTranslation('spendingCuts');
    const locale: SupportedLocale = useLocale();
    const trend: ReturnType<typeof cutTrend> = cutTrend(suggestion);
    if (trend === 'rose') {
        return t('tip.rose', { percent: formatRateBps(riseBps(suggestion) ?? 0, locale) });
    }
    return t(`tip.${trend}`);
}

function useReasonText(suggestion: CutSuggestion): string | null {
    const { t }: UseTranslationResponse<'spendingCuts', undefined> = useTranslation('spendingCuts');
    const locale: SupportedLocale = useLocale();
    const reason: CutReason = cutReason(suggestion);
    if (reason === null) {
        return null;
    }
    if (reason === 'beyondAverage') {
        return t('tip.beyondAverage', { amount: formatWhole(belowAverageMinor(suggestion), locale) });
    }
    return reason === 'tinyCut' ? t('tip.tinyCut', { amount: formatWhole(MIN_VISIBLE_CUT_MINOR, locale) }) : t('tip.noCut');
}

function TipLines({ suggestion, cuts }: Omit<CutTipProps, 'name'>): ReactElement {
    const { t }: UseTranslationResponse<'spendingCuts', undefined> = useTranslation('spendingCuts');
    const locale: SupportedLocale = useLocale();
    const average: string = suggestion.averageMinor === null ? t('tip.noValue') : formatWhole(suggestion.averageMinor, locale);
    return (
        <ul className="flex flex-col gap-0.5">
            <TipLine
                label={t('tip.spent', { month: formatMonthName(cuts.month, locale) })}
                value={formatWhole(suggestion.spentMinor, locale)}
            />
            <TipLine label={t('tip.average', { count: cuts.averageMonths })} value={average} />
            {hasVisibleCut(suggestion) ? (
                <TipLine
                    label={t('tip.limit', { month: formatMonthName(cuts.limitMonth, locale) })}
                    value={t('tip.limitValue', {
                        amount: formatWhole(suggestion.limitMinor, locale),
                        cut: formatWhole(suggestion.cutMinor, locale)
                    })}
                />
            ) : null}
        </ul>
    );
}

export function CutTip({ suggestion, cuts, name }: CutTipProps): ReactElement {
    const trend: string = useTrendText(suggestion);
    const reason: string | null = useReasonText(suggestion);
    return (
        <div className="flex min-w-52 flex-col gap-1.5">
            <span className="font-semibold">{name}</span>
            <TipLines suggestion={suggestion} cuts={cuts} />
            <span className="border-t border-border pt-1.5">{trend}</span>
            {reason === null ? null : <span className="text-content-muted">{reason}</span>}
        </div>
    );
}
