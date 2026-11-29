import type { EvolutionRange } from '../types';

const MONTHS_IN_YEAR: number = 12;

const RANGE_MONTHS: Readonly<Record<Exclude<EvolutionRange, 'all'>, number>> = {
    '6m': 6,
    '1y': 12,
    '3y': 36
};

function monthKey(year: number, monthIndex: number): string {
    return `${String(year)}-${String(monthIndex + 1).padStart(2, '0')}`;
}

export function rangeFromMonth(range: EvolutionRange, today: Date): string | undefined {
    if (range === 'all') {
        return undefined;
    }
    const total: number = today.getFullYear() * MONTHS_IN_YEAR + today.getMonth() - (RANGE_MONTHS[range] - 1);
    return monthKey(Math.floor(total / MONTHS_IN_YEAR), total % MONTHS_IN_YEAR);
}
