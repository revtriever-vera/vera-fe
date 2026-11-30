import type { TFunction } from 'i18next';
import { formatCurrency } from '@/shared/lib/format/currency';
import { formatIsoDate, formatMonthYear } from '@/shared/lib/format/date';
import type { SupportedLocale } from '@/shared/lib/locale';
import type { Sustain, SustainCoverage, SustainIncome, SustainPortfolio, SustainSpending } from '../types';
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

function moneyOrNull(context: ExplainContext, amountMinor: number | null): string | null {
    return amountMinor === null ? null : money(context, amountMinor);
}

function percentOrNull(context: ExplainContext, bps: number | null): string | null {
    return bps === null ? null : formatFloorPercent(bps, context.locale);
}

function optionalRow(label: string, value: string | null): readonly ExplainRow[] {
    return value === null ? [] : [{ label, value }];
}

function countedNote(count: number, note: (count: number) => string): readonly string[] {
    return count > 0 ? [note(count)] : [];
}

export interface SustainableInput {
    readonly rateBps: number;
    readonly portfolio: SustainPortfolio;
    readonly monthlyMinor: number;
}

export function sustainableInput(sustain: Sustain): SustainableInput | null {
    if (sustain.portfolio === null || sustain.sustainable === null) {
        return null;
    }
    return { rateBps: sustain.rateBps, portfolio: sustain.portfolio, monthlyMinor: sustain.sustainable.monthlyMinor };
}

export function sustainableBlock(context: ExplainContext, input: SustainableInput): ExplainBlockContent {
    const { t, locale }: ExplainContext = context;
    return {
        heading: t('explain.sustainable.heading'),
        formula: t('explain.sustainable.formula', { rate: formatRate(input.rateBps, locale) }),
        rows: [
            {
                label: t('explain.sustainable.netWorth', { date: formatIsoDate(input.portfolio.asOf, locale) }),
                value: money(context, input.portfolio.totalMinor)
            },
            { label: t('explain.sustainable.monthly'), value: money(context, input.monthlyMinor) }
        ],
        notes: [
            t('explain.sustainable.reserve'),
            ...countedNote(input.portfolio.missingQuotes, (count: number): string => t('explain.sustainable.missingQuotes', { count }))
        ]
    };
}

function windowLabels(
    context: ExplainContext,
    from: string | null | undefined,
    to: string | null | undefined
): { from: string; to: string } {
    return { from: formatMonthYear(from ?? '', context.locale), to: formatMonthYear(to ?? '', context.locale) };
}

export function spendingBlock(context: ExplainContext, spending: SustainSpending, coverage: SustainCoverage): ExplainBlockContent {
    const { t }: ExplainContext = context;
    const window: { from: string; to: string } = windowLabels(context, spending.months[0], spending.months.at(-1));
    return {
        heading: t('explain.spending.heading'),
        formula: t('explain.spending.formula'),
        rows: [
            ...optionalRow(t('explain.spending.average'), moneyOrNull(context, spending.averageMinor)),
            ...optionalRow(t('explain.spending.fixedAverage'), moneyOrNull(context, spending.fixedAverageMinor)),
            { label: t('explain.spending.coverage'), value: formatFloorPercent(coverage.totalBps, context.locale) },
            ...optionalRow(t('explain.spending.fixedCoverage'), percentOrNull(context, coverage.fixedBps))
        ],
        notes: [
            t('explain.spending.window', { count: spending.months.length, ...window }),
            ...(coverage.fixedBps === null ? [] : [t('explain.spending.fixedNote')]),
            t('explain.spending.rounding')
        ]
    };
}

function incomeRows(context: ExplainContext, income: SustainIncome): readonly ExplainRow[] {
    const { t }: ExplainContext = context;
    const groceriesMonths: string | null = income.groceriesMonths === null ? null : String(income.groceriesMonths);
    return [
        ...optionalRow(t('explain.income.total'), moneyOrNull(context, income.totalMinor)),
        ...optionalRow(t('explain.income.average'), moneyOrNull(context, income.monthlyAverageMinor)),
        ...optionalRow(t('explain.income.fixedCoverage'), percentOrNull(context, income.fixedCoverageBps)),
        ...optionalRow(t('explain.income.groceries'), moneyOrNull(context, income.groceriesAverageMinor)),
        ...optionalRow(t('explain.income.groceriesMonths'), groceriesMonths)
    ];
}

function incomeNotes(context: ExplainContext, income: SustainIncome): readonly string[] {
    const { t }: ExplainContext = context;
    const { ledger }: SustainIncome['sources'] = income.sources;
    return [
        t('explain.income.window', { count: income.months, ...windowLabels(context, income.fromMonth, income.toMonth) }),
        ...(income.state === 'short_history' ? [t('explain.income.short')] : []),
        ...countedNote(ledger, (count: number): string => t('explain.income.estimated', { count })),
        ...countedNote(income.excludedCount, (count: number): string => t('explain.income.excluded', { count }))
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
