import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { FactList, type FactItem } from '@/shared/ui/fact-list';
import { Money } from '@/shared/ui/money';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { formatMonthName } from '../../lib/format-month';
import { useCategoryLabel, type CategoryLabel } from '../../lib/use-category-label';
import type { MonthlySummary, MonthlySurplus, SummaryCategoryRow } from '../../types';
import { countExpenseEntries, type SurplusEntryFilter } from '../lib/surplus-entries';
import { surplusReasonMessages } from '../lib/surplus-reasons';

export interface SurplusAnswerBodyProps {
    readonly summary: MonthlySummary;
    readonly surplus: MonthlySurplus;
    readonly canEdit: boolean;
    readonly busy: boolean;
    readonly confirmingCoverage: boolean;
    readonly onOpenEntries: (filter: SurplusEntryFilter) => void;
    readonly onUploadClick: () => void;
    readonly onConfirmComplete: () => void;
    readonly noticeSlot: ReactElement | null;
    readonly inlinePanelSlot: ReactElement | null;
}

interface HeadlineData {
    readonly amountMinor: number;
    readonly subtitle: string;
    readonly filter: SurplusEntryFilter;
}

function AnswerHeadline({
    headline,
    currency,
    monthLabel,
    onOpen
}: {
    readonly headline: HeadlineData;
    readonly currency: string;
    readonly monthLabel: string;
    readonly onOpen: () => void;
}): ReactElement {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    const locale: SupportedLocale = useLocale();
    const formatted: string = formatCurrency(headline.amountMinor, currency, locale);
    return (
        <div className="flex flex-col items-start gap-1">
            <button
                type="button"
                onClick={onOpen}
                aria-label={t('spending.answer.openProof', { amount: formatted, month: monthLabel })}
                className="rounded-control text-start transition-colors hover:text-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
                <Money
                    amountMinor={headline.amountMinor}
                    currency={currency}
                    className="block text-[clamp(1.875rem,8vw,2.375rem)] leading-[1.08] font-extrabold tracking-[-0.03em]"
                />
            </button>
            <p className="text-base leading-snug text-content">{headline.subtitle}</p>
        </div>
    );
}

function topCategoriesLine(
    categories: readonly SummaryCategoryRow[],
    currency: string,
    locale: SupportedLocale,
    categoryLabel: CategoryLabel
): string | null {
    const top: readonly SummaryCategoryRow[] = categories
        .filter((row: SummaryCategoryRow): boolean => row.spentMinor > 0)
        .slice(0, 3);
    if (top.length === 0) {
        return null;
    }
    const items: readonly string[] = top.map(
        (row: SummaryCategoryRow): string =>
            `${categoryLabel(row).toLocaleLowerCase(locale)} ${formatCurrency(row.spentMinor, currency, locale)}`
    );
    return new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' }).format(items);
}

function clickableFact(
    id: string,
    label: string,
    amountMinor: number,
    currency: string,
    filter: SurplusEntryFilter,
    onOpenEntries: (filter: SurplusEntryFilter) => void
): FactItem {
    return {
        id,
        label,
        value: <Money amountMinor={amountMinor} currency={currency} />,
        onClick: (): void => {
            onOpenEntries(filter);
        }
    };
}

function buildFactItems(
    surplus: MonthlySurplus,
    currency: string,
    expenseCount: number,
    t: UseTranslationResponse<'newVera', undefined>['t'],
    onOpenEntries: (filter: SurplusEntryFilter) => void
): readonly FactItem[] {
    const items: FactItem[] = [];
    if (surplus.status !== 'no_income') {
        items.push(clickableFact('income', t('spending.facts.income'), surplus.incomeMinor, currency, 'income', onOpenEntries));
    }
    items.push(
        clickableFact(
            'expenses',
            t('spending.facts.expenses', { count: expenseCount }),
            surplus.expensesMinor,
            currency,
            'expenses',
            onOpenEntries
        )
    );
    if (surplus.undetailedCardMinor > 0) {
        items.push(
            clickableFact(
                'undetailed-card',
                t('spending.facts.undetailedCard'),
                surplus.undetailedCardMinor,
                currency,
                'card_payment',
                onOpenEntries
            )
        );
    }
    if (surplus.unverifiedInflowMinor > 0) {
        items.push(
            clickableFact(
                'unverified-inflows',
                t('spending.facts.unverifiedInflows'),
                surplus.unverifiedInflowMinor,
                currency,
                'unverified_inflow',
                onOpenEntries
            )
        );
    }
    return items;
}

function PartialBox({
    reasons,
    canConfirm,
    busy,
    confirmingCoverage,
    onUploadClick,
    onConfirmComplete
}: {
    readonly reasons: readonly string[];
    readonly canConfirm: boolean;
    readonly busy: boolean;
    readonly confirmingCoverage: boolean;
    readonly onUploadClick: () => void;
    readonly onConfirmComplete: () => void;
}): ReactElement {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    const messages: readonly string[] = surplusReasonMessages(t, reasons);
    return (
        <div className="flex flex-col gap-2.5 rounded-md border border-accent-soft bg-accent-tint p-3.5">
            <h3 className="text-base font-extrabold text-content">{t('spending.partial.title')}</h3>
            <ul className="flex flex-col gap-1.5 text-sm leading-relaxed text-content">
                {messages.map((message: string): ReactElement => (
                    <li key={message}>{message}</li>
                ))}
            </ul>
            <div className="flex flex-wrap gap-2 pt-0.5">
                <Button variant="primary" size="lg" disabled={busy} onClick={onUploadClick} className="min-h-12 flex-1">
                    {t('spending.uploadAnotherButton')}
                </Button>
                {canConfirm ? (
                    <Button
                        variant="secondary"
                        size="lg"
                        loading={confirmingCoverage}
                        disabled={busy}
                        onClick={onConfirmComplete}
                        className="min-h-12"
                    >
                        {confirmingCoverage ? t('spending.partial.confirming') : t('spending.partial.confirmComplete')}
                    </Button>
                ) : null}
            </div>
        </div>
    );
}

function NoIncomeBox({
    reasons,
    busy,
    onUploadClick
}: {
    readonly reasons: readonly string[];
    readonly busy: boolean;
    readonly onUploadClick: () => void;
}): ReactElement {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    const messages: readonly string[] = surplusReasonMessages(t, reasons);
    return (
        <div className="flex flex-col gap-2.5 rounded-md border border-accent-soft bg-accent-tint p-3.5">
            <h3 className="text-base font-extrabold text-content">{t('spending.noIncome.title')}</h3>
            <p className="text-sm leading-relaxed text-content">{t('spending.noIncome.body')}</p>
            {messages.length === 0 ? null : (
                <ul className="flex flex-col gap-1 text-sm leading-relaxed text-content-muted">
                    {messages.map((message: string): ReactElement => (
                        <li key={message}>{message}</li>
                    ))}
                </ul>
            )}
            <Button variant="primary" size="lg" block disabled={busy} onClick={onUploadClick} className="min-h-12">
                {t('spending.uploadAnotherButton')}
            </Button>
        </div>
    );
}

function headlineDataOf(
    surplus: MonthlySurplus,
    monthLabel: string,
    expenseCount: number,
    t: UseTranslationResponse<'newVera', undefined>['t']
): HeadlineData {
    if (surplus.status === 'no_income' || surplus.savedMinor === null) {
        return {
            amountMinor: surplus.expensesMinor,
            subtitle: t('spending.answer.spentNoIncome', { month: monthLabel, count: expenseCount }),
            filter: 'expenses'
        };
    }
    const saved: number = surplus.savedMinor;
    const isPartial: boolean = surplus.status === 'partial';
    const key: 'savedIn' | 'shortIn' | 'savedPartialIn' | 'shortPartialIn' =
        saved >= 0 ? (isPartial ? 'savedPartialIn' : 'savedIn') : isPartial ? 'shortPartialIn' : 'shortIn';
    return {
        amountMinor: Math.abs(saved),
        subtitle: t(`spending.answer.${key}`, { month: monthLabel }),
        filter: 'all'
    };
}

function SurplusFooterActions({
    entryCount,
    showUpload,
    busy,
    onOpenAll,
    onUploadClick
}: {
    readonly entryCount: number;
    readonly showUpload: boolean;
    readonly busy: boolean;
    readonly onOpenAll: () => void;
    readonly onUploadClick: () => void;
}): ReactElement {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    return (
        <div className="flex flex-wrap gap-2">
            <Button variant="ghost" block onClick={onOpenAll} className="min-h-11 text-accent-strong hover:bg-accent-tint">
                {t('spending.reviewEntries', { count: entryCount })}
            </Button>
            {showUpload ? (
                <Button variant="secondary" block disabled={busy} onClick={onUploadClick} className="min-h-11">
                    {t('spending.uploadAnotherButton')}
                </Button>
            ) : null}
        </div>
    );
}

export function SurplusAnswerBody({
    summary,
    surplus,
    canEdit,
    busy,
    confirmingCoverage,
    onOpenEntries,
    onUploadClick,
    onConfirmComplete,
    noticeSlot,
    inlinePanelSlot
}: SurplusAnswerBodyProps): ReactElement {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    const locale: SupportedLocale = useLocale();
    const categoryLabel: CategoryLabel = useCategoryLabel();
    const monthLabel: string = formatMonthName(summary.month, locale);
    const expenseCount: number = countExpenseEntries(surplus.entries);
    const headline: HeadlineData = headlineDataOf(surplus, monthLabel, expenseCount, t);
    const facts: readonly FactItem[] = buildFactItems(surplus, summary.currency, expenseCount, t, onOpenEntries);
    const topList: string | null = topCategoriesLine(summary.categories, summary.currency, locale, categoryLabel);
    const isPartial: boolean = surplus.status === 'partial';
    const isNoIncome: boolean = surplus.status === 'no_income';
    return (
        <>
            <AnswerHeadline
                headline={headline}
                currency={summary.currency}
                monthLabel={monthLabel}
                onOpen={(): void => onOpenEntries(headline.filter)}
            />
            {noticeSlot}
            {inlinePanelSlot}
            {isNoIncome ? <NoIncomeBox reasons={surplus.reasons} busy={busy} onUploadClick={onUploadClick} /> : null}
            <FactList items={facts} />
            {topList === null ? null : <p className="text-sm text-content-muted">{t('spending.answer.topCategories', { list: topList })}</p>}
            {isPartial ? (
                <PartialBox
                    reasons={surplus.reasons}
                    canConfirm={canEdit && !surplus.coverage.complete}
                    busy={busy}
                    confirmingCoverage={confirmingCoverage}
                    onUploadClick={onUploadClick}
                    onConfirmComplete={onConfirmComplete}
                />
            ) : null}
            <SurplusFooterActions
                entryCount={surplus.entries.length}
                showUpload={canEdit && !isPartial && !isNoIncome}
                busy={busy}
                onOpenAll={(): void => onOpenEntries('all')}
                onUploadClick={onUploadClick}
            />
        </>
    );
}
