import type { ReactElement } from 'react';
import { Link } from '@tanstack/react-router';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Explain } from '@/shared/lib/explain/explain';
import { EXPLAIN_POINTS } from '@/shared/lib/explain/explain-topic.types';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { formatDeltaBps } from '../../lib/format-bps';
import { useCategoryLabel, type CategoryLabel } from '../../lib/use-category-label';
import { FLEXIBILITY, type SummaryCategoryRow } from '../../types';
import { AVERAGE_WINDOW_MONTHS } from '../lib/average-window';
import { shouldHighlight } from '../lib/delta-highlight';

export interface BarTooltipProps {
    readonly row: SummaryCategoryRow;
    readonly month: string;
    readonly currency: string;
    readonly averageMonths: number;
}

function AverageLines({ row, currency, averageMonths }: Omit<BarTooltipProps, 'month'>): ReactElement {
    const { t }: UseTranslationResponse<'spendingSummary', undefined> = useTranslation('spendingSummary');
    const locale: SupportedLocale = useLocale();
    if (row.averageMinor === null) {
        return <span>{t('tooltip.noAverage')}</span>;
    }
    return (
        <>
            <span>{t('tooltip.average', { value: formatCurrency(row.averageMinor, currency, locale) })}</span>
            {averageMonths < AVERAGE_WINDOW_MONTHS ? (
                <span className="text-content-muted">{t('tooltip.averageMonths', { count: averageMonths })}</span>
            ) : null}
        </>
    );
}

function DeltaLine({ row }: { readonly row: SummaryCategoryRow }): ReactElement | null {
    const { t }: UseTranslationResponse<'spendingSummary', undefined> = useTranslation('spendingSummary');
    const locale: SupportedLocale = useLocale();
    if (row.deltaBps === null) {
        return null;
    }
    return (
        <span className="flex flex-wrap items-center gap-x-2">
            <span>{t('tooltip.delta', { delta: formatDeltaBps(row.deltaBps, locale) })}</span>
            {shouldHighlight(row) ? (
                <Explain
                    topic={{ trigger: 'spending_above_average', classKey: null }}
                    point={EXPLAIN_POINTS.spendingAboveAverage}
                    tone="caution"
                />
            ) : null}
        </span>
    );
}

export function BarTooltip({ row, month, currency, averageMonths }: BarTooltipProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingSummary', undefined> = useTranslation('spendingSummary');
    const locale: SupportedLocale = useLocale();
    const label: CategoryLabel = useCategoryLabel();
    return (
        <div className="flex flex-col gap-0.5">
            <span className="font-semibold">{label(row)}</span>
            <span>{t('tooltip.spent', { value: formatCurrency(row.spentMinor, currency, locale) })}</span>
            <AverageLines row={row} currency={currency} averageMonths={averageMonths} />
            <DeltaLine row={row} />
            <span>{t('tooltip.transactions', { count: row.transactionCount })}</span>
            <span className="text-content-muted">
                {row.flexibility === FLEXIBILITY.flexible ? t('tooltip.kindFlexible') : t('tooltip.kindFixed')}
            </span>
            <Link
                to="/spending/transactions"
                search={{ month, categoryId: row.categoryId }}
                className="mt-1 w-fit font-semibold underline underline-offset-2"
            >
                {t('tooltip.viewTransactions')}
            </Link>
        </div>
    );
}
