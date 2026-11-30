import type { ReactElement } from 'react';
import { Link } from '@tanstack/react-router';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { buttonVariants } from '@/shared/ui/button';
import { PageHeader } from '@/shared/ui/page-header';
import { MonthSwitcher } from '../../components/month-switcher';
import type { MonthlySummary } from '../../types';

export interface SummaryHeaderProps {
    readonly summary: MonthlySummary | undefined;
    readonly onMonthChange: (month: string) => void;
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

export function SummaryHeader({ summary, onMonthChange }: SummaryHeaderProps): ReactElement {
    const { t }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const actions: ReactElement | null =
        summary?.hasData === true ? <HeaderActions summary={summary} onMonthChange={onMonthChange} /> : null;
    return <PageHeader title={t('layout.title')} actions={actions} />;
}
