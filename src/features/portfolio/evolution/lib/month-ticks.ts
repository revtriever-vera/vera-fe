import { PLOT_WIDTH, slotCenter } from '@/shared/lib/chart-scale';
import type { XTick } from '@/shared/ui/chart-frame';

const MAX_LABELS: number = 12;

export function monthTicks(labels: readonly string[]): readonly XTick[] {
    const step: number = Math.max(1, Math.ceil(labels.length / MAX_LABELS));
    const last: number = labels.length - 1;
    return labels.flatMap((label: string, index: number): readonly XTick[] => {
        const shown: boolean = index === last || (index % step === 0 && last - index >= step);
        if (!shown) {
            return [];
        }
        const narrowHidden: boolean = index !== last && ((index / step) % 2 === 1 || last - index < 2 * step);
        return [{ key: String(index), label, ratio: slotCenter(index, labels.length) / PLOT_WIDTH, narrowHidden }];
    });
}

const DAY_MS: number = 86400000;
const LAST_MONTH_RATIO: number = 0.94;
const NARROW_FROM_RATIO: number = 0.85;

export interface DateWindow {
    readonly fromDate: string;
    readonly toDate: string;
}

export interface MonthStart {
    readonly date: string;
    readonly withYear: boolean;
}

function dayOf(iso: string): number {
    const [year, month, day]: number[] = iso.slice(0, 10).split('-').map(Number);
    return Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1) / DAY_MS;
}

export function dateRatio(date: string, window: DateWindow): number {
    const span: number = dayOf(window.toDate) - dayOf(window.fromDate);
    if (span <= 0) {
        return 1;
    }
    return Math.min(1, Math.max(0, (dayOf(date) - dayOf(window.fromDate)) / span));
}

function monthStarts(window: DateWindow): readonly string[] {
    const from: Date = new Date(dayOf(window.fromDate) * DAY_MS);
    const last: number = dayOf(window.toDate);
    const starts: string[] = [];
    let cursor: Date = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + 1, 1));
    while (cursor.getTime() / DAY_MS <= last) {
        starts.push(cursor.toISOString().slice(0, 10));
        cursor = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1));
    }
    return starts;
}

export function calendarMonthTicks(window: DateWindow, labelOf: (start: MonthStart) => string, endLabel: string): readonly XTick[] {
    const marks: readonly XTick[] = monthStarts(window)
        .map((date: string, index: number): XTick => {
            const ratio: number = dateRatio(date, window);
            const label: string = labelOf({ date, withYear: index === 0 || date.slice(5, 7) === '01' });
            return { key: date, label, ratio, narrowHidden: ratio > NARROW_FROM_RATIO };
        })
        .filter((tick: XTick): boolean => tick.ratio <= LAST_MONTH_RATIO);
    return [...marks, { key: 'end', label: endLabel, ratio: 1, narrowHidden: false }];
}
