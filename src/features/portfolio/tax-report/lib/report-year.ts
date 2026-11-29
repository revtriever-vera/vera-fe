import type { ReportYearRange } from '../types';

const LAST_FILING_MONTH: number = 4;

export function defaultReportYear(today: Date): number {
    const year: number = today.getFullYear();
    return today.getMonth() <= LAST_FILING_MONTH ? year - 1 : year;
}

export function reportYearChoices(range: ReportYearRange | null, selected: number): readonly number[] {
    if (range === null) {
        return [selected];
    }
    const count: number = Math.max(range.maxYear - range.minYear + 1, 0);
    return Array.from({ length: count }, (_: unknown, index: number): number => range.maxYear - index);
}

export function nearestReportYear(range: ReportYearRange, year: number): number {
    return Math.min(Math.max(year, range.minYear), range.maxYear);
}

export function yearEnd(year: number): string {
    return `${String(year)}-12-31`;
}
