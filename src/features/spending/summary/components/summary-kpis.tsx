import type { ReactElement, ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Button } from '@/shared/ui/button';
import { KpiTile } from '@/shared/ui/kpi';
import { formatRateBps } from '../../lib/format-bps';
import type { MonthlySummary } from '../../types';
import { useMonthSummary } from '../api/use-summary.query';
import { isIncomeMissing } from '../lib/income-missing';

type SpendingSummaryKey = 'kpis.incomePendingText' | 'kpis.incomeInviteText' | 'kpis.incomeInviteViewerText';

export interface SummaryKpisProps {
    readonly summary: MonthlySummary;
    readonly onChangeIncome: () => void;
    readonly extra?: ReactNode;
}

const GRID: string =
    'grid grid-cols-1 gap-4 min-[640px]:grid-cols-2 lg:grid-cols-4 lg:has-[>:nth-child(5)]:grid-cols-3 xl:has-[>:nth-child(5)]:grid-cols-5 xl:has-[>:nth-child(5)]:gap-3 xl:has-[>:nth-child(5)]:*:p-4';

function IncomeSupport({ mode, onChangeIncome }: { readonly mode: string; readonly onChangeIncome: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'spendingSummary', undefined> = useTranslation('spendingSummary');
    return (
        <span className="flex flex-wrap items-center gap-x-2">
            <span>{mode === 'declared' ? t('kpis.incomeDeclared') : t('kpis.incomeFromTransactions')}</span>
            <button
                type="button"
                aria-label={t('kpis.incomeChangeLabel')}
                onClick={onChangeIncome}
                className="font-semibold text-accent-strong underline underline-offset-2"
            >
                {t('kpis.incomeChange')}
            </button>
        </span>
    );
}

function useIncomeStillComing(summary: MonthlySummary): boolean {
    const previousMonth: string | null = summary.isPartial ? summary.previousMonth : null;
    const previous: UseQueryResult<MonthlySummary> = useMonthSummary(previousMonth);
    return previousMonth !== null && previous.data !== undefined && previous.data.income.minor > 0;
}

function inviteTextKey(stillComing: boolean, canEdit: boolean): SpendingSummaryKey {
    if (stillComing) {
        return 'kpis.incomePendingText';
    }
    return canEdit ? 'kpis.incomeInviteText' : 'kpis.incomeInviteViewerText';
}

function IncomeInvite({ summary, onChangeIncome }: Omit<SummaryKpisProps, 'extra'>): ReactElement {
    const { t }: UseTranslationResponse<'spendingSummary', undefined> = useTranslation('spendingSummary');
    const { canEdit } = useRole();
    const stillComing: boolean = useIncomeStillComing(summary);
    return (
        <div className="surface-card flex flex-col items-start justify-between gap-3 p-5 lg:col-span-2 lg:last:col-span-3">
            <div className="flex flex-col gap-1">
                <h2 className="text-sm font-semibold text-content">
                    {stillComing ? t('kpis.incomePendingTitle') : t('kpis.incomeInviteTitle')}
                </h2>
                <p className="text-sm text-pretty text-content-muted">{t(inviteTextKey(stillComing, canEdit))}</p>
            </div>
            {canEdit ? (
                <Button variant="secondary" size="sm" onClick={onChangeIncome}>
                    {t('kpis.incomeInviteAction')}
                </Button>
            ) : null}
        </div>
    );
}

function NoIncomeKpis({ summary, onChangeIncome, extra = null }: SummaryKpisProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingSummary', undefined> = useTranslation('spendingSummary');
    const locale: SupportedLocale = useLocale();
    return (
        <section aria-label={t('kpis.label')} className={GRID}>
            <KpiTile
                label={t('kpis.expenses')}
                info={t('kpis.expensesInfo')}
                value={formatCurrency(summary.expensesMinor, summary.currency, locale)}
            />
            <IncomeInvite summary={summary} onChangeIncome={onChangeIncome} />
            {extra}
        </section>
    );
}

export function SummaryKpis({ summary, onChangeIncome, extra = null }: SummaryKpisProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingSummary', undefined> = useTranslation('spendingSummary');
    const locale: SupportedLocale = useLocale();
    if (isIncomeMissing(summary)) {
        return <NoIncomeKpis summary={summary} onChangeIncome={onChangeIncome} extra={extra} />;
    }
    const money = (minor: number): string => formatCurrency(minor, summary.currency, locale);
    const rate: string | undefined = summary.savingsRateBps === null ? undefined : formatRateBps(summary.savingsRateBps, locale);
    return (
        <section aria-label={t('kpis.label')} className={GRID}>
            <KpiTile
                label={t('kpis.income')}
                info={t('kpis.incomeInfo')}
                value={money(summary.income.minor)}
                support={<IncomeSupport mode={summary.income.mode} onChangeIncome={onChangeIncome} />}
            />
            <KpiTile label={t('kpis.expenses')} info={t('kpis.expensesInfo')} value={money(summary.expensesMinor)} />
            <KpiTile label={t('kpis.saved')} info={t('kpis.savedInfo')} value={money(summary.savedMinor)} support={rate} focus />
            <KpiTile
                label={t('kpis.goal')}
                info={t('kpis.goalInfo')}
                value={money(summary.goal.minor)}
                support={formatRateBps(summary.goal.bps, locale)}
            />
            {extra}
        </section>
    );
}
