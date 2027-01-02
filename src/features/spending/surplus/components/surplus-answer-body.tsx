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
import { partialNeedsFile, surplusReasonMessages } from '../lib/surplus-reasons';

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

type SurplusAnswerKey = 'savedIn' | 'shortIn' | 'savedPartialIn' | 'shortPartialIn';

const HEADLINE_BTN_CLASS: string =
    'rounded-control text-start transition-colors hover:text-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';

function AnswerHeadline(props: {
    readonly headline: HeadlineData;
    readonly currency: string;
    readonly monthLabel: string;
    readonly onOpen: () => void;
}): ReactElement {
    const { headline, currency, monthLabel, onOpen } = props;
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    const locale: SupportedLocale = useLocale();
    const formatted: string = formatCurrency(headline.amountMinor, currency, locale);
    return (
        <div className="flex flex-col items-start gap-1">
            <button
                type="button"
                onClick={onOpen}
                aria-label={t('spending.answer.openProof', { amount: formatted, month: monthLabel })}
                className={HEADLINE_BTN_CLASS}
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
    const top: readonly SummaryCategoryRow[] = categories.filter((row: SummaryCategoryRow): boolean => row.spentMinor > 0).slice(0, 3);
    if (top.length === 0) {
        return null;
    }
    const items: readonly string[] = top.map(
        (row: SummaryCategoryRow): string =>
            `${categoryLabel(row).toLocaleLowerCase(locale)} ${formatCurrency(row.spentMinor, currency, locale)}`
    );
    return new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' }).format(items);
}

function buildFactItems(
    surplus: MonthlySurplus,
    currency: string,
    expenseCount: number,
    t: UseTranslationResponse<'newVera', undefined>['t'],
    onOpenEntries: (filter: SurplusEntryFilter) => void
): readonly FactItem[] {
    const row = (id: string, label: string, amountMinor: number, filter: SurplusEntryFilter): FactItem => ({
        id,
        label,
        value: <Money amountMinor={amountMinor} currency={currency} />,
        onClick: (): void => {
            onOpenEntries(filter);
        }
    });
    const items: FactItem[] = [];
    if (surplus.status !== 'no_income') {
        items.push(
            row('income', t('spending.facts.income'), surplus.incomeMinor, 'income'),
            row('expenses', t('spending.facts.expenses', { count: expenseCount }), surplus.expensesMinor, 'expenses')
        );
    }
    if (surplus.undetailedCardMinor > 0) {
        items.push(row('undetailed-card', t('spending.facts.undetailedCard'), surplus.undetailedCardMinor, 'card_payment'));
    }
    if (surplus.unverifiedInflowMinor > 0) {
        items.push(row('unverified-inflows', t('spending.facts.unverifiedInflows'), surplus.unverifiedInflowMinor, 'unverified_inflow'));
    }
    return items;
}

function PartialActions(props: {
    readonly canUpload: boolean;
    readonly canConfirm: boolean;
    readonly busy: boolean;
    readonly confirmingCoverage: boolean;
    readonly onUploadClick: () => void;
    readonly onConfirmComplete: () => void;
}): ReactElement | null {
    const { canUpload, canConfirm, busy, confirmingCoverage, onUploadClick, onConfirmComplete } = props;
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    if (!canUpload && !canConfirm) {
        return null;
    }
    const confirmLabel: string = confirmingCoverage ? t('spending.partial.confirming') : t('spending.partial.confirmComplete');
    return (
        <div className="flex flex-wrap gap-2 pt-0.5">
            {canUpload ? (
                <Button variant="primary" size="lg" disabled={busy} onClick={onUploadClick} className="min-h-12 flex-1">
                    {t('spending.uploadAnotherButton')}
                </Button>
            ) : null}
            {canConfirm ? (
                <Button
                    variant="secondary"
                    size="lg"
                    loading={confirmingCoverage}
                    disabled={busy}
                    onClick={onConfirmComplete}
                    className="min-h-12"
                >
                    {confirmLabel}
                </Button>
            ) : null}
        </div>
    );
}

function PartialBox(props: {
    readonly reasons: readonly string[];
    readonly canUpload: boolean;
    readonly canConfirm: boolean;
    readonly busy: boolean;
    readonly confirmingCoverage: boolean;
    readonly onUploadClick: () => void;
    readonly onConfirmComplete: () => void;
}): ReactElement {
    const { reasons, canUpload, canConfirm, busy, confirmingCoverage, onUploadClick, onConfirmComplete } = props;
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
            <PartialActions
                canUpload={canUpload}
                canConfirm={canConfirm}
                busy={busy}
                confirmingCoverage={confirmingCoverage}
                onUploadClick={onUploadClick}
                onConfirmComplete={onConfirmComplete}
            />
        </div>
    );
}

function NoIncomeBox(props: {
    readonly reasons: readonly string[];
    readonly canUpload: boolean;
    readonly busy: boolean;
    readonly onUploadClick: () => void;
}): ReactElement {
    const { reasons, canUpload, busy, onUploadClick } = props;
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
            {canUpload ? (
                <Button variant="primary" size="lg" block disabled={busy} onClick={onUploadClick} className="min-h-12">
                    {t('spending.uploadAnotherButton')}
                </Button>
            ) : null}
        </div>
    );
}

function answerKeyOf(saved: number, isPartial: boolean): SurplusAnswerKey {
    if (saved >= 0) {
        return isPartial ? 'savedPartialIn' : 'savedIn';
    }
    return isPartial ? 'shortPartialIn' : 'shortIn';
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
    const key: SurplusAnswerKey = answerKeyOf(surplus.savedMinor, surplus.status === 'partial');
    return { amountMinor: Math.abs(surplus.savedMinor), subtitle: t(`spending.answer.${key}`, { month: monthLabel }), filter: 'all' };
}

function SurplusFooterActions({ entryCount, onOpenAll }: { readonly entryCount: number; readonly onOpenAll: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    return (
        <Button variant="ghost" block onClick={onOpenAll} className="min-h-11 text-accent-strong shadow-none! hover:bg-accent-tint">
            {t('spending.reviewEntries', { count: entryCount })}
        </Button>
    );
}

function renderStatusNote(
    surplus: MonthlySurplus,
    canEdit: boolean,
    busy: boolean,
    confirmingCoverage: boolean,
    onUploadClick: () => void,
    onConfirmComplete: () => void
): ReactElement | null {
    if (surplus.status === 'no_income') {
        return <NoIncomeBox reasons={surplus.reasons} canUpload={canEdit} busy={busy} onUploadClick={onUploadClick} />;
    }
    if (surplus.status === 'partial') {
        return (
            <PartialBox
                reasons={surplus.reasons}
                canUpload={canEdit && partialNeedsFile(surplus.reasons)}
                canConfirm={canEdit && !surplus.coverage.complete}
                busy={busy}
                confirmingCoverage={confirmingCoverage}
                onUploadClick={onUploadClick}
                onConfirmComplete={onConfirmComplete}
            />
        );
    }
    return null;
}

export function SurplusAnswerBody(props: SurplusAnswerBodyProps): ReactElement {
    const { summary, surplus, canEdit, busy, confirmingCoverage, onOpenEntries, onUploadClick, onConfirmComplete } = props;
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    const locale: SupportedLocale = useLocale();
    const categoryLabel: CategoryLabel = useCategoryLabel();
    const monthLabel: string = formatMonthName(summary.month, locale);
    const expenseCount: number = countExpenseEntries(surplus.entries);
    const headline: HeadlineData = headlineDataOf(surplus, monthLabel, expenseCount, t);
    const facts: readonly FactItem[] = buildFactItems(surplus, summary.currency, expenseCount, t, onOpenEntries);
    const topList: string | null = topCategoriesLine(summary.categories, summary.currency, locale, categoryLabel);
    const showStatusBeforeFacts: boolean = surplus.status === 'no_income';
    const statusNote: ReactElement | null = renderStatusNote(surplus, canEdit, busy, confirmingCoverage, onUploadClick, onConfirmComplete);
    const openHeadline = (): void => {
        onOpenEntries(headline.filter);
    };
    const openAll = (): void => {
        onOpenEntries('all');
    };
    return (
        <>
            <AnswerHeadline headline={headline} currency={summary.currency} monthLabel={monthLabel} onOpen={openHeadline} />
            {props.noticeSlot}
            {props.inlinePanelSlot}
            {showStatusBeforeFacts ? statusNote : null}
            {facts.length === 0 ? null : <FactList items={facts} />}
            {topList === null ? null : (
                <p className="text-sm text-content-muted">{t('spending.answer.topCategories', { list: topList })}</p>
            )}
            {showStatusBeforeFacts ? null : statusNote}
            <SurplusFooterActions entryCount={surplus.entries.length} onOpenAll={openAll} />
        </>
    );
}
