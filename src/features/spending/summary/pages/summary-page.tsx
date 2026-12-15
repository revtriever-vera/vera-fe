import { useEffect, useState, type ReactElement, type ReactNode } from 'react';
import { useNavigate, useSearch, type UseNavigateResult } from '@tanstack/react-router';
import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { FailureAlert } from '@/shared/ui/failure-alert';
import { Loading, Skeleton } from '@/shared/ui/skeleton';
import { IncomeModeDialog } from '../../components/income-mode-dialog';
import { SpendingEmptyState } from '../../components/spending-empty-state';
import type { MonthlySummary, TransactionView } from '../../types';
import { RecurringSummaryCard } from '../../recurring/components/recurring-summary-card';
import { monthOfIso } from '../../transactions/lib/manual-expense-dates';
import { UncategorizedSpotlight } from '../../uncategorized/components/uncategorized-spotlight';
import { useSummary } from '../api/use-summary.query';
import { SpendingBars } from '../components/spending-bars';
import { SummaryHeader } from '../components/summary-header';
import { SummaryKpis } from '../components/summary-kpis';
import { SummaryNotes } from '../components/summary-notes';
import { landingMonth } from '../lib/landing-month';

const SKELETON_BARS: readonly number[] = [0, 1, 2, 3, 4, 5];

function SummaryLoading(): ReactElement {
    const { t }: UseTranslationResponse<'spendingSummary', undefined> = useTranslation('spendingSummary');
    return (
        <Loading label={t('loading')} className="flex flex-col gap-section">
            <div className="grid grid-cols-1 gap-4 min-[640px]:grid-cols-2 lg:grid-cols-4">
                {SKELETON_BARS.slice(0, 4).map((key: number): ReactElement => (
                    <Skeleton key={key} className="h-24 w-full" />
                ))}
            </div>
            <div className="flex flex-col gap-section">
                {SKELETON_BARS.map((key: number): ReactElement => (
                    <Skeleton key={key} className="h-8 w-full" />
                ))}
            </div>
        </Loading>
    );
}

function SummaryFailure({ error, onRetry }: { readonly error: Error; readonly onRetry: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'spendingSummary', undefined> = useTranslation('spendingSummary');
    return (
        <div className="flex flex-col items-start gap-3">
            <FailureAlert error={error} title={t('loadError')} />
            <Button variant="secondary" onClick={onRetry}>
                {t('retry')}
            </Button>
        </div>
    );
}

interface SummaryContentProps {
    readonly summary: MonthlySummary;
    readonly onChangeIncome: () => void;
    readonly kpiExtra?: ReactNode;
}

function PartialNote(): ReactElement {
    const { t }: UseTranslationResponse<'spendingSummary', undefined> = useTranslation('spendingSummary');
    return <p className="text-xs text-content-subtle">{t('header.partialNote')}</p>;
}

function SummaryContent({ summary, onChangeIncome, kpiExtra }: SummaryContentProps): ReactElement {
    if (!summary.hasData) {
        return <SpendingEmptyState showExpenseExample />;
    }
    return (
        <div className="flex flex-col gap-section">
            <div className="flex flex-col gap-2">
                <SummaryKpis summary={summary} onChangeIncome={onChangeIncome} extra={kpiExtra} />
                {summary.isPartial ? <PartialNote /> : null}
            </div>
            <UncategorizedSpotlight summary={summary} />
            <SummaryNotes summary={summary} />
            <SpendingBars summary={summary} />
            <RecurringSummaryCard />
        </div>
    );
}

export interface SummaryPageProps {
    readonly kpiExtra?: ReactNode;
}

function useLandingRedirect(requested: string | undefined, summary: MonthlySummary | undefined): boolean {
    const navigate: UseNavigateResult<string> = useNavigate();
    const target: string | null = landingMonth(requested, summary);
    useEffect((): void => {
        if (target !== null) {
            void navigate({ to: '/spending', search: { month: target }, replace: true });
        }
    }, [navigate, target]);
    return target !== null;
}

function SummaryBody({
    summary,
    onChangeIncome,
    kpiExtra
}: { readonly summary: UseQueryResult<MonthlySummary> } & Omit<SummaryContentProps, 'summary'>): ReactElement | null {
    if (summary.data !== undefined) {
        return <SummaryContent summary={summary.data} onChangeIncome={onChangeIncome} kpiExtra={kpiExtra} />;
    }
    if (summary.error === null) {
        return <SummaryLoading />;
    }
    return (
        <SummaryFailure
            error={summary.error}
            onRetry={(): void => {
                void summary.refetch();
            }}
        />
    );
}

export function SummaryPage({ kpiExtra }: SummaryPageProps): ReactElement {
    const search: { month?: string } = useSearch({ from: '/_auth/_app/spending/' });
    const navigate: UseNavigateResult<string> = useNavigate();
    const summary: UseQueryResult<MonthlySummary> = useSummary(search.month);
    const redirecting: boolean = useLandingRedirect(search.month, summary.isPlaceholderData ? undefined : summary.data);
    const [incomeOpen, setIncomeOpen] = useState<boolean>(false);
    const goToMonth = (month: string): void => {
        void navigate({ to: '/spending', search: { month } });
    };
    const showExpense = (transaction: TransactionView): void => {
        goToMonth(monthOfIso(transaction.date));
    };
    return (
        <section className="flex flex-col gap-section">
            <SummaryHeader summary={redirecting ? undefined : summary.data} onMonthChange={goToMonth} onExpenseCreated={showExpense} />
            {redirecting ? (
                <SummaryLoading />
            ) : (
                <SummaryBody
                    summary={summary}
                    onChangeIncome={(): void => {
                        setIncomeOpen(true);
                    }}
                    kpiExtra={kpiExtra}
                />
            )}
            <IncomeModeDialog open={incomeOpen} onOpenChange={setIncomeOpen} />
        </section>
    );
}
