import { useId, useRef, type ReactElement, type RefObject } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useDebouncedValue } from '@/shared/lib/use-debounced-value';
import { SearchInput } from '@/shared/ui/search-input';
import { useCatalogSearch } from '../../assets/api/use-catalog-search.query';
import type { CatalogAsset, CatalogGroup, CatalogSearchResponse } from '../../assets/types';
import type { ClassColorKey, HoldingView } from '../../types';
import { catalogOptions, heldPositionsById, matchesQuery, type AssetOption } from '../lib/asset-options';
import { AssetListbox, type AssetGroup } from './asset-listbox';

const SEARCH_DEBOUNCE_MS: number = 250;

export interface SearchableAssetsProps {
    readonly group: CatalogGroup | null;
    readonly searchLabel: string;
    readonly listLabel: string;
    readonly held: readonly AssetOption[];
    readonly holdings: readonly HoldingView[];
    readonly accept: (asset: CatalogAsset) => boolean;
    readonly query: string;
    readonly colorKey: ClassColorKey;
    readonly currency: string;
    readonly onQuery: (query: string) => void;
    readonly onPick: (option: AssetOption) => void;
}

interface Results {
    readonly groups: readonly AssetGroup[];
    readonly count: number;
    readonly search: UseQueryResult<CatalogSearchResponse>;
}

type ResultsInput = Pick<SearchableAssetsProps, 'group' | 'held' | 'holdings' | 'accept' | 'query'>;

function useResults({ group, held, holdings, accept, query }: ResultsInput): Results {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const debounced: string = useDebouncedValue(query.trim(), SEARCH_DEBOUNCE_MS);
    const search: UseQueryResult<CatalogSearchResponse> = useCatalogSearch({ group, q: debounced });
    const mine: readonly AssetOption[] = held.filter((option: AssetOption): boolean => matchesQuery(option, query));
    const shown: ReadonlySet<string> = new Set<string>(held.map((option: AssetOption): string => option.pick.assetId));
    const others: readonly AssetOption[] = catalogOptions((search.data?.data ?? []).filter(accept), heldPositionsById(holdings), shown);
    const groups: readonly AssetGroup[] = [
        { id: 'held', label: t('where.held'), options: mine },
        { id: 'catalog', label: mine.length > 0 ? t('where.others') : t('where.assets'), options: others }
    ].filter((item: AssetGroup): boolean => item.options.length > 0);
    return { groups, count: mine.length + others.length, search };
}

function ResultsStatus({ results }: { readonly results: Results }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const settled: boolean = results.search.data !== undefined || results.search.isError;
    return <output className="sr-only">{settled ? t('where.results', { count: results.count }) : ''}</output>;
}

function EmptyLine({ results }: { readonly results: Results }): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    if (results.count > 0) {
        return null;
    }
    if (results.search.isError) {
        return <p className="text-sm text-content-muted">{t('where.searchFailed')}</p>;
    }
    return <p className="text-sm text-content-muted">{results.search.data === undefined ? t('where.searching') : t('where.empty')}</p>;
}

interface SearchBoxProps {
    readonly label: string;
    readonly query: string;
    readonly listId: string;
    readonly hasResults: boolean;
    readonly input: RefObject<HTMLInputElement | null>;
    readonly onQuery: (query: string) => void;
}

function SearchBox({ label, query, listId, hasResults, input, onQuery }: SearchBoxProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    return (
        // eslint-disable-next-line sonar/S6819 -- keyboard delegation wrapper: ArrowDown moves from the search box to the results
        <div
            role="presentation"
            data-autofocus
            className="sticky -top-3 z-10 -mx-1 flex flex-col gap-1.5 bg-surface px-1 pt-3 pb-2"
            onKeyDown={(event): void => {
                if (event.key === 'ArrowDown' && hasResults) {
                    event.preventDefault();
                    document.getElementById(listId)?.querySelector<HTMLElement>('[role="option"]')?.focus();
                }
            }}
        >
            <span className="text-sm font-medium text-content">{label}</span>
            <SearchInput value={query} onChange={onQuery} placeholder={t('where.searchPlaceholder')} label={label} inputRef={input} />
        </div>
    );
}

export function SearchableAssets({
    group,
    searchLabel,
    listLabel,
    held,
    holdings,
    accept,
    query,
    colorKey,
    currency,
    onQuery,
    onPick
}: SearchableAssetsProps): ReactElement {
    const results: Results = useResults({ group, held, holdings, accept, query });
    const listId: string = useId();
    const input: RefObject<HTMLInputElement | null> = useRef<HTMLInputElement | null>(null);
    return (
        <div className="flex flex-col gap-3">
            <SearchBox label={searchLabel} query={query} listId={listId} hasResults={results.count > 0} input={input} onQuery={onQuery} />
            <ResultsStatus results={results} />
            <EmptyLine results={results} />
            {results.count === 0 ? null : (
                <AssetListbox
                    id={listId}
                    label={listLabel}
                    groups={results.groups}
                    colorKey={colorKey}
                    currency={currency}
                    showHeldTag
                    onPick={onPick}
                    onLeaveTop={(): void => {
                        input.current?.focus();
                    }}
                />
            )}
        </div>
    );
}
