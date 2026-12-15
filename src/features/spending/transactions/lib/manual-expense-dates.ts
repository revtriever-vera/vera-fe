const MS_PER_DAY: number = 86_400_000;
const ISO_DATE_LENGTH: number = 10;
const MONTH_LENGTH: number = 7;

export const MANUAL_EXPENSE_MAX_AGE_DAYS: number = 90;

export interface ManualExpenseWindow {
    readonly min: string;
    readonly max: string;
}

export function localTodayIso(now: Date = new Date()): string {
    const month: string = String(now.getMonth() + 1).padStart(2, '0');
    const day: string = String(now.getDate()).padStart(2, '0');
    return `${String(now.getFullYear())}-${month}-${day}`;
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
