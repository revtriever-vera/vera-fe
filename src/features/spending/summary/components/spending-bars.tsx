import { useId, type ReactElement } from 'react';
import { Link } from '@tanstack/react-router';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { InfoHint } from '@/shared/ui/info-hint';
import { formatDeltaBps, formatRateBps } from '../../lib/format-bps';
import { useCategoryLabel, type CategoryLabel } from '../../lib/use-category-label';
import { FLEXIBILITY, type MonthlySummary, type SummaryCategoryRow } from '../../types';
import { AVERAGE_WINDOW_MONTHS } from '../lib/average-window';
import { barScale } from '../lib/bar-scale';
import { SpendingBarRow } from './spending-bar-row';
import { UncategorizedRow } from './uncategorized-row';

export interface SpendingBarsProps {
    readonly summary: MonthlySummary;
}

function rowSentence(
    t: ReturnType<typeof useTranslation<'spendingSummary'>>['t'],
    row: SummaryCategoryRow,
    parts: {
        readonly name: string;
        readonly kind: string;
        readonly spent: string;
        readonly average: string;
        readonly delta: string;
    }
): string {
    if (row.isNew) {
        return t('list.itemNew', parts);
    }
    return row.averageMinor === null || row.deltaBps === null ? t('list.itemPlain', parts) : t('list.item', parts);
}

function TextRow({ row, summary }: { readonly row: SummaryCategoryRow; readonly summary: MonthlySummary }): ReactElement {
    const { t }: UseTranslationResponse<'spendingSummary', undefined> = useTranslation('spendingSummary');
    const { t: tSpending }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const locale: SupportedLocale = useLocale();
    const label: CategoryLabel = useCategoryLabel();
    const money = (minor: number): string => formatCurrency(minor, summary.currency, locale);
    const sentence: string = rowSentence(t, row, {
        name: label(row),
        kind: tSpending(`categories.flexibility.${row.flexibility === FLEXIBILITY.flexible ? FLEXIBILITY.flexible : FLEXIBILITY.fixed}`),
        spent: money(row.spentMinor),
        average: money(row.averageMinor ?? 0),
        delta: formatDeltaBps(row.deltaBps ?? 0, locale)
    });
    return (
        <li>
            {sentence}{' '}
            <Link to="/spending/transactions" search={{ month: summary.month, categoryId: row.categoryId }}>
                {t('list.transactions', { name: label(row) })}
            </Link>
        </li>
    );
}

function TextAlternative({ summary }: SpendingBarsProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingSummary', undefined> = useTranslation('spendingSummary');
    const locale: SupportedLocale = useLocale();
    return (
        <ul aria-label={t('list.label')} className="sr-only">
            {summary.categories.map((row: SummaryCategoryRow): ReactElement => (
                <TextRow key={row.categoryId} row={row} summary={summary} />
            ))}
            {summary.uncategorizedMinor > 0 ? (
                <li>
                    {t('list.uncategorized', { spent: formatCurrency(summary.uncategorizedMinor, summary.currency, locale) })}{' '}
                    <Link to="/spending/transactions" search={{ month: summary.month, uncategorized: true }}>
                        {t('list.uncategorizedTransactions')}
                    </Link>
                </li>
            ) : null}
        </ul>
    );
}

function useBarsInfo(summary: MonthlySummary): string {
    const { t }: UseTranslationResponse<'spendingSummary', undefined> = useTranslation('spendingSummary');
    const locale: SupportedLocale = useLocale();
    const months: number = AVERAGE_WINDOW_MONTHS;
    if (summary.fixedMinor <= 0) {
        return t('bars.info', { months });
    }
    const fixed: string = formatCurrency(summary.fixedMinor, summary.currency, locale);
    if (summary.fixedShareBps === null) {
        return t('bars.infoFixedNoIncome', { months, fixed });
    }
    return t('bars.infoFixed', { months, fixed, share: formatRateBps(summary.fixedShareBps, locale) });
}

export function SpendingBars({ summary }: SpendingBarsProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingSummary', undefined> = useTranslation('spendingSummary');
    const headingId: string = useId();
    const info: string = useBarsInfo(summary);
    const scale: number = barScale(summary.categories, summary.uncategorizedMinor);
    return (
        <section aria-labelledby={headingId} className="surface-card flex min-w-0 flex-col gap-3 p-5">
            <div className="flex items-center gap-1.5">
                <h2 id={headingId} className="text-base font-semibold text-content">
                    {t('bars.title')}
                </h2>
                <InfoHint title={t('bars.title')} text={info} />
            </div>
            <ul className="-mx-2 flex flex-col">
                {summary.categories.map((row: SummaryCategoryRow): ReactElement => (
                    <SpendingBarRow
                        key={row.categoryId}
                        row={row}
                        scale={scale}
                        month={summary.month}
                        currency={summary.currency}
                        averageMonths={summary.averageMonths}
                    />
                ))}
                {summary.uncategorizedMinor > 0 ? (
                    <UncategorizedRow
                        valueMinor={summary.uncategorizedMinor}
                        count={summary.uncategorizedCount}
                        scale={scale}
                        month={summary.month}
                        currency={summary.currency}
                    />
                ) : null}
            </ul>
            <TextAlternative summary={summary} />
        </section>
    );
}
