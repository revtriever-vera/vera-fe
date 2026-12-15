import type { MonthlySummary } from '../../types';

export function isIncomeMissing(summary: Pick<MonthlySummary, 'income'>): boolean {
    return summary.income.mode === 'transactions' && summary.income.fromTransactionsMinor === 0;
}
