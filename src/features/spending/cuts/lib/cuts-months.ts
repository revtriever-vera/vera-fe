import type { CutsResponse } from '../../types';

const FIRST_MONTH: string = '2000-01';
const MONTHS_PER_YEAR: number = 12;
const MONTH_PATTERN: RegExp = /^(\d{4})-(\d{2})$/;
const RADIX: number = 10;
const YEAR_DIGITS: number = 4;
const MONTH_DIGITS: number = 2;

export function shiftMonth(month: string, delta: number): string {
    const match: RegExpMatchArray | null = MONTH_PATTERN.exec(month);
    if (match === null) {
        return month;
    }
    const year: number = Number.parseInt(match[1] ?? '0', RADIX);
    const monthIndex: number = Number.parseInt(match[2] ?? '1', RADIX) - 1;
    const index: number = year * MONTHS_PER_YEAR + monthIndex + delta;
    const shiftedYear: string = String(Math.floor(index / MONTHS_PER_YEAR)).padStart(YEAR_DIGITS, '0');
    const shiftedMonth: string = String((index % MONTHS_PER_YEAR) + 1).padStart(MONTH_DIGITS, '0');
    return `${shiftedYear}-${shiftedMonth}`;
}

export function previousCutsMonth(cuts: Pick<CutsResponse, 'month'>): string | null {
    return cuts.month <= FIRST_MONTH ? null : shiftMonth(cuts.month, -1);
}

export function nextCutsMonth(cuts: Pick<CutsResponse, 'month' | 'isPartial'>): string | null {
    return cuts.isPartial ? null : shiftMonth(cuts.month, 1);
}
