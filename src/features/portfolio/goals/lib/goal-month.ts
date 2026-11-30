const MONTHS_IN_YEAR: number = 12;
const ISO_MONTH_LENGTH: number = 7;

export interface YearMonth {
    readonly month: string;
    readonly year: string;
}

export const NO_MONTH: YearMonth = { month: '', year: '' };

function pad(value: number): string {
    return String(value).padStart(2, '0');
}

export function yearMonthOf(iso: string | null): YearMonth {
    if (iso === null) {
        return NO_MONTH;
    }
    const [year, month]: string[] = iso.split('-');
    return { month: String(Number(month ?? '1')), year: year ?? '' };
}

export function lastDayOfMonth(year: number, month: number): string {
    const day: number = new Date(Date.UTC(year, month, 0)).getUTCDate();
    return `${String(year)}-${pad(month)}-${pad(day)}`;
}

export function hasMonth(value: YearMonth): boolean {
    return value.month !== '' && value.year !== '';
}

export function isPartialMonth(value: YearMonth): boolean {
    return (value.month === '') !== (value.year === '');
}

export function sameMonth(iso: string | null, value: YearMonth): boolean {
    return iso !== null && hasMonth(value) && iso.slice(0, ISO_MONTH_LENGTH) === `${value.year}-${pad(Number(value.month))}`;
}

export function targetDateOf(value: YearMonth, original: string | null): string | null {
    if (!hasMonth(value)) {
        return null;
    }
    return sameMonth(original, value) ? original : lastDayOfMonth(Number(value.year), Number(value.month));
}

export function monthIndexOf(iso: string): number {
    const [year, month]: number[] = iso.split('-').map(Number);
    return (year ?? 0) * MONTHS_IN_YEAR + (month ?? 1) - 1;
}

export function isAfterThisMonth(value: YearMonth, today: string): boolean {
    return monthIndexOf(lastDayOfMonth(Number(value.year), Number(value.month))) > monthIndexOf(today);
}

export function yearChoices(today: string, count: number): readonly string[] {
    const first: number = Number(today.slice(0, 4));
    return Array.from({ length: count }, (_: unknown, index: number): string => String(first + index));
}
