import { useMemo, useState, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Modal } from '@/shared/ui/modal';
import { Money } from '@/shared/ui/money';
import { cn } from '@/shared/lib/cn';
import { formatIsoDayMonth } from '@/shared/lib/format/date';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { InstitutionAvatar } from '../../components/institution-avatar';
import { formatMonthName } from '../../lib/format-month';
import { useCategoryLabel, type CategoryLabel } from '../../lib/use-category-label';
import type { AccountView, CategoryView, SurplusCardIssue, SurplusEntry } from '../../types';
import { officialLogoUrl } from '../lib/account-candidates';
import {
    accountNamesById,
    categoriesByIdMap,
    filterSurplusEntries,
    groupSurplusEntries,
    type SurplusEntryFilter,
    type SurplusEntryGroup,
    type SurplusGroupLabels
} from '../lib/surplus-entries';

export interface SurplusEntriesModalProps {
    readonly month: string;
    readonly currency: string;
    readonly entries: readonly SurplusEntry[];
    readonly categories: readonly CategoryView[];
    readonly accounts: readonly AccountView[];
    readonly initialFilter: SurplusEntryFilter;
    readonly onClose: () => void;
}

const CARD_ISSUE_KEYS: Readonly<Record<SurplusCardIssue, 'missing_card_statement' | 'card_total_mismatch' | 'ambiguous_card_payment'>> = {
    missing_card_statement: 'missing_card_statement',
    card_total_mismatch: 'card_total_mismatch',
    ambiguous_card_payment: 'ambiguous_card_payment'
};

function availableFilters(entries: readonly SurplusEntry[]): readonly SurplusEntryFilter[] {
    const filters: SurplusEntryFilter[] = ['all', 'income', 'expenses'];
    if (entries.some((item: SurplusEntry): boolean => item.kind === 'card_payment')) {
        filters.push('card_payment');
    }
    if (entries.some((item: SurplusEntry): boolean => item.kind === 'unverified_inflow')) {
        filters.push('unverified_inflow');
    }
    return filters;
}

function entryBadgeText(entry: SurplusEntry, t: UseTranslationResponse<'newVera', undefined>['t']): string | null {
    if (entry.kind === 'refund') {
        return t('spending.entries.badges.refund');
    }
    if (entry.kind === 'unverified_inflow') {
        return t('spending.entries.badges.unverified');
    }
    if (entry.cardIssue !== null) {
        return t(`spending.entries.badges.${CARD_ISSUE_KEYS[entry.cardIssue]}`);
    }
    return null;
}

function EntryRow({
    entry,
    currency,
    locale,
    account
}: {
    readonly entry: SurplusEntry;
    readonly currency: string;
    readonly locale: SupportedLocale;
    readonly account: AccountView | undefined;
}): ReactElement {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    const logoUrl: string | null = officialLogoUrl(account?.institutionLogoUrl);
    const badge: string | null = entryBadgeText(entry, t);
    const shownAmount: number = entry.kind === 'unverified_inflow' ? entry.amountMinor : entry.countedMinor;
    return (
        <li className="grid grid-cols-[3rem_minmax(0,1fr)_auto] items-start gap-2 border-t border-border py-2.5 text-sm first:border-t-0">
            <span className="numeric text-content-muted">{formatIsoDayMonth(entry.date, locale)}</span>
            <span className="flex min-w-0 flex-col gap-0.5">
                <span className="break-words font-semibold text-content">{entry.description}</span>
                <span className="flex flex-wrap items-center gap-1.5 text-xs text-content-muted">
                    {logoUrl === null ? null : (
                        <InstitutionAvatar name={account?.institutionName ?? account?.name ?? null} logoUrl={logoUrl} size="sm" />
                    )}
                    {account === undefined ? null : <span>{account.name}</span>}
                    {badge === null ? null : <Badge tone="caution">{badge}</Badge>}
                </span>
            </span>
            <Money
                amountMinor={shownAmount}
                currency={currency}
                tone={shownAmount > 0 ? 'positive' : 'default'}
                className="shrink-0 font-bold"
            />
        </li>
    );
}

function FilterBar({
    filters,
    active,
    onSelect
}: {
    readonly filters: readonly SurplusEntryFilter[];
    readonly active: SurplusEntryFilter;
    readonly onSelect: (filter: SurplusEntryFilter) => void;
}): ReactElement {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    return (
        <div role="group" aria-label={t('spending.entries.filtersLabel')} className="flex flex-wrap gap-1.5">
            {filters.map((filter: SurplusEntryFilter): ReactElement => {
                const selected: boolean = filter === active;
                return (
                    <button
                        key={filter}
                        type="button"
                        aria-pressed={selected}
                        onClick={(): void => {
                            onSelect(filter);
                        }}
                        className={cn(
                            'min-h-11 rounded-control border px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                            selected
                                ? 'border-content bg-content text-accent-contrast'
                                : 'border-border bg-surface text-content hover:bg-surface-muted'
                        )}
                    >
                        {t(`spending.entries.filters.${filter}`)}
                    </button>
                );
            })}
        </div>
    );
}

function EntryGroupSection({
    group,
    currency,
    locale,
    accountsById
}: {
    readonly group: SurplusEntryGroup;
    readonly currency: string;
    readonly locale: SupportedLocale;
    readonly accountsById: ReadonlyMap<string, AccountView>;
}): ReactElement {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    return (
        <details open className="border-b border-border last:border-b-0">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-2 font-bold text-content">
                <span>{group.label}</span>
                <span className="flex flex-col items-end text-end">
                    <Money amountMinor={group.totalMinor} currency={currency} className="text-sm font-extrabold" />
                    <span className="text-xs font-medium text-content-muted">
                        {t('spending.entries.count', { count: group.entries.length })}
                    </span>
                </span>
            </summary>
            <ul className="pb-2">
                {group.entries.map((entry: SurplusEntry): ReactElement => (
                    <EntryRow
                        key={entry.transactionId}
                        entry={entry}
                        currency={currency}
                        locale={locale}
                        account={accountsById.get(entry.accountId)}
                    />
                ))}
            </ul>
        </details>
    );
}

function EntriesBody({
    entries,
    filter,
    currency,
    locale,
    categoriesById,
    accountsById,
    onSelectFilter
}: {
    readonly entries: readonly SurplusEntry[];
    readonly filter: SurplusEntryFilter;
    readonly currency: string;
    readonly locale: SupportedLocale;
    readonly categoriesById: ReadonlyMap<string, CategoryView>;
    readonly accountsById: ReadonlyMap<string, AccountView>;
    readonly onSelectFilter: (next: SurplusEntryFilter) => void;
}): ReactElement {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    const categoryLabel: CategoryLabel = useCategoryLabel();
    const labels: SurplusGroupLabels = {
        income: t('spending.entries.groups.income'),
        cardPayment: t('spending.entries.groups.card_payment'),
        unverifiedInflow: t('spending.entries.groups.unverified_inflow')
    };
    const filtered: readonly SurplusEntry[] = filterSurplusEntries(entries, filter);
    const groups: readonly SurplusEntryGroup[] = groupSurplusEntries(filtered, categoriesById, categoryLabel, labels);
    return (
        <div className="flex flex-col gap-4">
            <FilterBar filters={availableFilters(entries)} active={filter} onSelect={onSelectFilter} />
            {groups.length === 0 ? (
                <p className="py-4 text-sm text-content-muted">{t('spending.entries.empty')}</p>
            ) : (
                <div>
                    {groups.map((group: SurplusEntryGroup): ReactElement => (
                        <EntryGroupSection
                            key={group.id}
                            group={group}
                            currency={currency}
                            locale={locale}
                            accountsById={accountsById}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

export function SurplusEntriesModal({
    month,
    currency,
    entries,
    categories,
    accounts,
    initialFilter,
    onClose
}: SurplusEntriesModalProps): ReactElement {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    const locale: SupportedLocale = useLocale();
    const [filter, setFilter] = useState<SurplusEntryFilter>(initialFilter);
    const categoriesById: ReadonlyMap<string, CategoryView> = useMemo(
        (): ReadonlyMap<string, CategoryView> => categoriesByIdMap(categories),
        [categories]
    );
    const accountsById: ReadonlyMap<string, AccountView> = useMemo(
        (): ReadonlyMap<string, AccountView> => accountNamesById(accounts),
        [accounts]
    );
    return (
        <Modal
            title={t('spending.entries.title', { month: formatMonthName(month, locale) })}
            size="mid"
            fullOnMobile
            onClose={onClose}
            footer={
                <Button variant="secondary" onClick={onClose} className="min-h-11">
                    {t('spending.entries.close')}
                </Button>
            }
        >
            <EntriesBody
                entries={entries}
                filter={filter}
                currency={currency}
                locale={locale}
                categoriesById={categoriesById}
                accountsById={accountsById}
                onSelectFilter={setFilter}
            />
        </Modal>
    );
}
