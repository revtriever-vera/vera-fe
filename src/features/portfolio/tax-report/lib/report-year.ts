import { REPORT_YEARS_SHOWN } from '../types';

const LAST_FILING_MONTH: number = 4;

export function defaultReportYear(today: Date): number {
    const year: number = today.getFullYear();
    return today.getMonth() <= LAST_FILING_MONTH ? year - 1 : year;
}

export function reportYearChoices(today: Date, selected: number): readonly number[] {
    const current: number = today.getFullYear();
    const recent: number[] = Array.from({ length: REPORT_YEARS_SHOWN }, (_: unknown, index: number): number => current - index);
    const years: Set<number> = new Set<number>([...recent, selected]);
    return [...years].sort((left: number, right: number): number => right - left);
}

export function yearEnd(year: number): string {
    return `${String(year)}-12-31`;
}
