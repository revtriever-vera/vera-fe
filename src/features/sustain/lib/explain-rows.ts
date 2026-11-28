import type { TFunction } from 'i18next';
import { formatCurrency } from '@/shared/lib/format/currency';
import { formatIsoDate, formatMonthYear } from '@/shared/lib/format/date';
import type { SupportedLocale } from '@/shared/lib/locale';
import type { Sustain, SustainIncome, SustainSpending } from '../types';
import { formatFloorPercent, formatRate } from './sustain-view';

export interface ExplainRow {
    readonly label: string;
    readonly value: string;
}

export interface ExplainBlockContent {
    readonly heading: string;
    readonly formula: string;
    readonly rows: readonly ExplainRow[];
    readonly notes: readonly string[];
}

export interface ExplainContext {
    readonly t: TFunction<'sustain'>;
    readonly locale: SupportedLocale;
    readonly currency: string;
}

function money(context: ExplainContext, amountMinor: number): string {
    return formatCurrency(amountMinor, context.currency, context.locale);
}

function optionalRow(label: string, value: string | null): readonly ExplainRow[] {
    return value === null ? [] : [{ label, value }];
}

export function sustainableBlock(context: ExplainContext, sustain: Sustain): ExplainBlockContent {
    const { t, locale }: ExplainContext = context;
    const missing: number = sustain.portfolio?.missingQuotes ?? 0;
    return {
        heading: t('explain.sustainable.heading'),
        formula: t('explain.sustainable.formula', { rate: formatRate(sustain.rateBps, locale) }),
        rows: [
            {
                label: t('explain.sustainable.netWorth', { date: formatIsoDate(sustain.portfolio?.asOf ?? '', locale) }),
                value: money(context, sustain.portfolio?.totalMinor ?? 0)
            },
            { label: t('explain.sustainable.monthly'), value: money(context, sustain.sustainable?.monthlyMinor ?? 0) }
        ],
        notes: [t('explain.sustainable.reserve'), ...(missing > 0 ? [t('explain.sustainable.missingQuotes', { count: missing })] : [])]
    };
}

function spendingWindow(context: ExplainContext, spending: SustainSpending): string {
    const from: string = formatMonthYear(spending.months[0] ?? '', context.locale);
    const to: string = formatMonthYear(spending.months.at(-1) ?? '', context.locale);
    return context.t('explain.spending.window', { count: spending.months.length, from, to });
}

export function spendingBlock(context: ExplainContext, sustain: Sustain, spending: SustainSpending): ExplainBlockContent {
    const { t, locale }: ExplainContext = context;
    const fixedBps: number | null = sustain.coverage?.fixedBps ?? null;
    return {
        heading: t('explain.spending.heading'),
        formula: t('explain.spending.formula'),
        rows: [
            { label: t('explain.spending.average'), value: money(context, spending.averageMinor ?? 0) },
            ...optionalRow(
                t('explain.spending.fixedAverage'),
                spending.fixedAverageMinor === null ? null : money(context, spending.fixedAverageMinor)
            ),
            { label: t('explain.spending.coverage'), value: formatFloorPercent(sustain.coverage?.totalBps ?? 0, locale) },
            ...optionalRow(t('explain.spending.fixedCoverage'), fixedBps === null ? null : formatFloorPercent(fixedBps, locale))
        ],
        notes: [spendingWindow(context, spending), t('explain.spending.fixedNote')]
    };
}

function incomeRows(context: ExplainContext, income: SustainIncome): readonly ExplainRow[] {
    const { t, locale }: ExplainContext = context;
    const nullableMoney = (amount: number | null): string | null => (amount === null ? null : money(context, amount));
    return [
        { label: t('explain.income.total'), value: money(context, income.totalMinor ?? 0) },
        ...optionalRow(t('explain.income.average'), nullableMoney(income.monthlyAverageMinor)),
        ...optionalRow(
            t('explain.income.fixedCoverage'),
            income.fixedCoverageBps === null ? null : formatFloorPercent(income.fixedCoverageBps, locale)
        ),
        ...optionalRow(t('explain.income.groceries'), nullableMoney(income.groceriesAverageMinor)),
        ...optionalRow(t('explain.income.groceriesMonths'), income.groceriesMonths === null ? null : String(income.groceriesMonths))
    ];
}

function incomeNotes(context: ExplainContext, income: SustainIncome): readonly string[] {
    const { t, locale }: ExplainContext = context;
    const from: string = formatMonthYear(income.fromMonth ?? '', locale);
    const to: string = formatMonthYear(income.toMonth ?? '', locale);
    return [
        t('explain.income.window', { count: income.months, from, to }),
        ...(income.state === 'short_history' ? [t('explain.income.short')] : []),
        ...(income.sources.ledger > 0 ? [t('explain.income.estimated', { count: income.sources.ledger })] : []),
        ...(income.excludedCount > 0 ? [t('explain.income.excluded', { count: income.excludedCount })] : [])
    ];
}

export function incomeBlock(context: ExplainContext, income: SustainIncome): ExplainBlockContent {
    return {
        heading: context.t('explain.income.heading'),
        formula: context.t('explain.income.formula'),
        rows: incomeRows(context, income),
        notes: incomeNotes(context, income)
    };
}
