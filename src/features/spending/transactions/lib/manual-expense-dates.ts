const MS_PER_DAY: number = 86_400_000;
const ISO_DATE_LENGTH: number = 10;
const MONTH_LENGTH: number = 7;

export const MANUAL_EXPENSE_MAX_AGE_DAYS: number = 90;

export interface ManualExpenseWindow {
    readonly min: string;
    readonly max: string;
}

const DEFAULT_TIMEZONE: string = 'America/Sao_Paulo';

export function companyTodayIso(timeZone: string = DEFAULT_TIMEZONE, now: Date = new Date()): string {
    const parts: Intl.DateTimeFormatPart[] = new Intl.DateTimeFormat('en', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).formatToParts(now);
    const date: Record<string, string> = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
    return [date['year'], date['month'], date['day']].join('-');
}

function shiftIso(iso: string, days: number): string {
    const [year, month, day]: number[] = iso.split('-').map(Number);
    const base: number = Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1);
    return new Date(base + days * MS_PER_DAY).toISOString().slice(0, ISO_DATE_LENGTH);
}

export function manualExpenseWindow(today: string): ManualExpenseWindow {
    return { min: shiftIso(today, -MANUAL_EXPENSE_MAX_AGE_DAYS), max: today };
}

export function monthOfIso(iso: string): string {
    return iso.slice(0, MONTH_LENGTH);
}
