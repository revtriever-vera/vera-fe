import type { ReactElement } from 'react';
import { Link } from '@tanstack/react-router';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { buttonVariants } from '@/shared/ui/button';
import { PageHeader } from '@/shared/ui/page-header';
import { MonthSwitcher } from '../../components/month-switcher';
import { ManualExpenseButton } from '../../transactions/components/manual-expense-button';
import type { MonthlySummary, TransactionView } from '../../types';

export interface SummaryHeaderProps {
    readonly summary: MonthlySummary | undefined;
    readonly onMonthChange: (month: string) => void;
    readonly onExpenseCreated: (transaction: TransactionView) => void;
}

function HeaderActions({
    summary,
    onMonthChange
}: {
    readonly summary: MonthlySummary;
    readonly onMonthChange: (month: string) => void;
}): ReactElement {
    const { t }: UseTranslationResponse<'spendingSummary', undefined> = useTranslation('spendingSummary');
    return (
        <>
            <MonthSwitcher
                month={summary.month}
                previousMonth={summary.previousMonth}
                nextMonth={summary.nextMonth}
                isPartial={summary.isPartial}
                onChange={onMonthChange}
            />
            <Link to="/spending/cuts" search={{ month: summary.month }} className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
                {t('header.cuts')}
            </Link>
        </>
    );
}

export function SummaryHeader({ summary, onMonthChange, onExpenseCreated }: SummaryHeaderProps): ReactElement {
    const { t }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const withData: boolean = summary?.hasData === true;
    const actions: ReactElement = (
        <>
            {summary !== undefined && withData ? <HeaderActions summary={summary} onMonthChange={onMonthChange} /> : null}
            <ManualExpenseButton size="sm" variant={summary?.hasData === false ? 'secondary' : 'primary'} onCreated={onExpenseCreated} />
        </>
    );
    return <PageHeader title={t('layout.title')} actions={actions} />;
}
