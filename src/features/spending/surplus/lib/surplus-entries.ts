import type { AccountView, CategoryView, SurplusEntry } from '../../types';
import type { CategoryLabel } from '../../lib/use-category-label';

export type SurplusEntryFilter = 'all' | 'income' | 'expenses' | 'card_payment' | 'unverified_inflow';

export interface SurplusEntryGroup {
    readonly id: string;
    readonly label: string;
    readonly totalMinor: number;
    readonly entries: readonly SurplusEntry[];
}

export interface SurplusGroupLabels {
    readonly income: string;
    readonly cardPayment: string;
    readonly unverifiedInflow: string;
}

export function isExpenseEntry(entry: SurplusEntry): boolean {
    if (entry.kind === 'expense' || entry.kind === 'refund') {
        return true;
    }
    return entry.kind === 'card_payment' && entry.countedMinor !== 0;
}

export function countExpenseEntries(entries: readonly SurplusEntry[]): number {
    return entries.filter(isExpenseEntry).length;
}

export function filterSurplusEntries(entries: readonly SurplusEntry[], filter: SurplusEntryFilter): readonly SurplusEntry[] {
    if (filter === 'all') {
        return entries;
    }
    if (filter === 'income') {
        return entries.filter((entry: SurplusEntry): boolean => entry.kind === 'income');
    }
    if (filter === 'expenses') {
        return entries.filter(isExpenseEntry);
    }
    return entries.filter((entry: SurplusEntry): boolean => entry.kind === filter);
}

export function categoriesByIdMap(categories: readonly CategoryView[]): ReadonlyMap<string, CategoryView> {
    const map: Map<string, CategoryView> = new Map();
    for (const category of categories) {
        map.set(category.id, category);
    }
    return map;
}

export function accountNamesById(accounts: readonly AccountView[]): ReadonlyMap<string, AccountView> {
    const map: Map<string, AccountView> = new Map();
    for (const account of accounts) {
        map.set(account.id, account);
    }
    return map;
}

function groupKeyOf(entry: SurplusEntry): string {
    if (entry.kind === 'income' || entry.kind === 'card_payment' || entry.kind === 'unverified_inflow') {
        return entry.kind;
    }
    return `category:${entry.categoryId ?? 'none'}`;
}

function groupLabelOf(
    entry: SurplusEntry,
    categoriesById: ReadonlyMap<string, CategoryView>,
    categoryLabel: CategoryLabel,
    labels: SurplusGroupLabels
): string {
    if (entry.kind === 'income') {
        return labels.income;
    }
    if (entry.kind === 'card_payment') {
        return labels.cardPayment;
    }
    if (entry.kind === 'unverified_inflow') {
        return labels.unverifiedInflow;
    }
    const category: CategoryView | null = entry.categoryId === null ? null : (categoriesById.get(entry.categoryId) ?? null);
    return categoryLabel(category);
}

function entryTotalOf(entry: SurplusEntry): number {
    return entry.kind === 'unverified_inflow' ? entry.amountMinor : entry.countedMinor;
}

export function groupSurplusEntries(
    entries: readonly SurplusEntry[],
    categoriesById: ReadonlyMap<string, CategoryView>,
    categoryLabel: CategoryLabel,
    labels: SurplusGroupLabels
): readonly SurplusEntryGroup[] {
    const grouped: Map<string, { label: string; totalMinor: number; entries: SurplusEntry[] }> = new Map();
    for (const entry of entries) {
        const key: string = groupKeyOf(entry);
        const current: { label: string; totalMinor: number; entries: SurplusEntry[] } | undefined = grouped.get(key);
        const contribution: number = entryTotalOf(entry);
        if (current === undefined) {
            grouped.set(key, {
                label: groupLabelOf(entry, categoriesById, categoryLabel, labels),
                totalMinor: contribution,
                entries: [entry]
            });
            continue;
        }
        current.totalMinor += contribution;
        current.entries.push(entry);
    }
    return Array.from(grouped.entries())
        .map(([id, value]): SurplusEntryGroup => ({ id, label: value.label, totalMinor: value.totalMinor, entries: value.entries }))
        .sort((left: SurplusEntryGroup, right: SurplusEntryGroup): number => Math.abs(right.totalMinor) - Math.abs(left.totalMinor));
}
