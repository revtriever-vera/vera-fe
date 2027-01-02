import { describe, expect, it } from 'vitest';
import { categoryId, defaultCategories } from '../../../../../test/fixtures/spending';
import type { CategoryView, SurplusEntry } from '../../types';
import {
    categoriesByIdMap,
    countExpenseEntries,
    filterSurplusEntries,
    groupSurplusEntries,
    type SurplusEntryGroup,
    type SurplusGroupLabels
} from './surplus-entries';

const LABELS: SurplusGroupLabels = {
    income: 'Entradas',
    cardPayment: 'Cartão, sem detalhe',
    unverifiedInflow: 'Entradas sem categoria'
};

function makeEntry(overrides: Partial<SurplusEntry>): SurplusEntry {
    return {
        transactionId: 'tx-1',
        accountId: 'acc-1',
        categoryId: categoryId('groceries'),
        date: '2026-12-10',
        description: 'Supermercado',
        kind: 'expense',
        amountMinor: -12000,
        countedMinor: -12000,
        cardIssue: null,
        refundOfId: null,
        ...overrides
    };
}

describe('surplusEntries', () => {
    it('conta apenas gastos efetivos e filtra por cada tipo de total', () => {
        const entries: readonly SurplusEntry[] = [
            makeEntry({
                transactionId: 'tx-inc',
                kind: 'income',
                categoryId: categoryId('income'),
                amountMinor: 780000,
                countedMinor: 780000
            }),
            makeEntry({ transactionId: 'tx-exp', kind: 'expense', amountMinor: -50000, countedMinor: -50000 }),
            makeEntry({ transactionId: 'tx-ref', kind: 'refund', amountMinor: 5000, countedMinor: 5000 }),
            makeEntry({
                transactionId: 'tx-card-open',
                kind: 'card_payment',
                categoryId: categoryId('card_payment'),
                amountMinor: -20000,
                countedMinor: -20000,
                cardIssue: 'missing_card_statement'
            }),
            makeEntry({
                transactionId: 'tx-card-settled',
                kind: 'card_payment',
                categoryId: categoryId('card_payment'),
                amountMinor: -15000,
                countedMinor: 0
            }),
            makeEntry({ transactionId: 'tx-unv', kind: 'unverified_inflow', categoryId: null, amountMinor: 30000, countedMinor: 0 })
        ];

        expect(countExpenseEntries(entries)).toBe(3);
        expect(filterSurplusEntries(entries, 'all')).toHaveLength(6);
        expect(filterSurplusEntries(entries, 'income')).toHaveLength(1);
        expect(filterSurplusEntries(entries, 'expenses')).toHaveLength(3);
        expect(filterSurplusEntries(entries, 'card_payment')).toHaveLength(2);
        expect(filterSurplusEntries(entries, 'unverified_inflow')).toHaveLength(1);
    });

    it('agrupa lançamentos por categoria e tipo, ordenando pelo maior valor absoluto', () => {
        const categories: ReadonlyMap<string, CategoryView> = categoriesByIdMap(defaultCategories().categories);
        const entries: readonly SurplusEntry[] = [
            makeEntry({ transactionId: 'tx-1', categoryId: categoryId('groceries'), amountMinor: -30000, countedMinor: -30000 }),
            makeEntry({ transactionId: 'tx-2', categoryId: categoryId('groceries'), amountMinor: -20000, countedMinor: -20000 }),
            makeEntry({ transactionId: 'tx-3', categoryId: categoryId('housing'), amountMinor: -200000, countedMinor: -200000 }),
            makeEntry({
                transactionId: 'tx-4',
                kind: 'income',
                categoryId: categoryId('income'),
                amountMinor: 780000,
                countedMinor: 780000
            })
        ];
        const labelOf = (cat: { readonly systemKey: string | null; readonly name: string | null } | null): string =>
            cat?.systemKey ?? 'Sem categoria';

        const groups: readonly SurplusEntryGroup[] = groupSurplusEntries(entries, categories, labelOf, LABELS);

        expect(groups.map((group: SurplusEntryGroup): string => group.label)).toEqual(['Entradas', 'housing', 'groceries']);
        expect(groups[2]?.totalMinor).toBe(-50000);
        expect(groups[2]?.entries).toHaveLength(2);
    });
});
