import type { ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useSummary } from '../../summary/api/use-summary.query';
import { currentMonth } from '../../transactions/lib/month-navigation';
import type { MonthlySummary } from '../../types';
import { UncategorizedSpotlight } from './uncategorized-spotlight';

export function CurrentMonthSpotlight(): ReactElement | null {
    const summary: UseQueryResult<MonthlySummary> = useSummary(currentMonth());
    if (summary.data === undefined) {
        return null;
    }
    return <UncategorizedSpotlight summary={summary.data} />;
}
