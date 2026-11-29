import { useEffect } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useNavigate, type UseNavigateResult } from '@tanstack/react-router';
import type { ReportYearRange, TaxReportResponse } from '../types';
import { outOfRangeOf } from './report-range';
import { nearestReportYear } from './report-year';

export function useOutOfRangeRedirect(query: UseQueryResult<TaxReportResponse>, year: number): void {
    const navigate: UseNavigateResult<string> = useNavigate();
    const range: ReportYearRange | null = outOfRangeOf(query.error);
    const target: number | null = range === null ? null : nearestReportYear(range, year);
    useEffect((): void => {
        if (target === null || target === year) {
            return;
        }
        void navigate({
            to: '.',
            search: (previous: Record<string, unknown>): Record<string, unknown> => ({ ...previous, year: target }),
            replace: true
        });
    }, [navigate, target, year]);
}
