import type { MonthlySummary } from '../../types';

export function landingMonth(requested: string | undefined, summary: MonthlySummary | undefined): string | null {
    if (requested !== undefined || summary === undefined || summary.availableMonths.includes(summary.month)) {
        return null;
    }
    const latest: string | undefined = summary.availableMonths.reduce<string | undefined>(
        (best: string | undefined, month: string): string => (best === undefined || month > best ? month : best),
        undefined
    );
    return latest ?? null;
}
