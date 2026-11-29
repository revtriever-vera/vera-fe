import { Info, Plus } from 'lucide-react';
import { useEffect, useRef, type KeyboardEvent, type ReactElement, type RefObject } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { UseQueryResult } from '@tanstack/react-query';
import { useLocale } from '@/shared/lib/i18n';
import { useDebouncedValue } from '@/shared/lib/use-debounced-value';
import { Alert } from '@/shared/ui/alert';
import { SearchInput } from '@/shared/ui/search-input';
import { Skeleton } from '@/shared/ui/skeleton';
import type { SupportedLocale } from '@/shared/lib/locale';
import type { AssetClassView } from '../../types';
import { useCatalogSearch } from '../api/use-catalog-search.query';
import { useQuotes, type QuoteBook } from '../api/use-quotes.query';
import { colorKeyForClassKey } from '../lib/asset-types';
import { catalogSearchTerm } from '../lib/cnpj';
import { formatUnitPrice } from '../lib/format-unit-price';
import { offersRegistration, pricedByPerson, registerDraft, registerOfferText, registerSpecOf, type RegisterDraft } from '../lib/own-asset';
import type { CatalogAsset, CatalogGroup, CatalogSearchResponse, Quote } from '../types';
import { CatalogSourceNote } from './catalog-source-note';
import { AssetResultItem, type ResultPrice } from './asset-result-item';

const SEARCH_DEBOUNCE_MS: number = 250;
const SKELETON_ROWS: readonly number[] = [0, 1, 2, 3];

export interface AssetSearchProps {
    readonly group: CatalogGroup;
    readonly typeName: string;
    readonly query: string;
    readonly onQueryChange: (query: string) => void;
    readonly pickedId: string | null;
    readonly heldAssetIds: ReadonlySet<string>;
    readonly classes: readonly AssetClassView[];
    readonly onPick: (asset: CatalogAsset) => void;
    readonly onRegister?: (draft: RegisterDraft) => void;
}

function priceOf(asset: CatalogAsset, book: QuoteBook, locale: SupportedLocale): ResultPrice {
    const quote: Quote | undefined = book.quotes.get(asset.id);
    if (quote !== undefined) {
        return { state: 'ready', text: formatUnitPrice(quote.price, quote.currency, locale) };
    }
    if (pricedByPerson(asset)) {
        return book.isLoading ? { state: 'pending' } : { state: 'none' };
    }
    const waiting: boolean = book.isLoading || (book.pending.has(asset.id) && !book.exhausted);
    return waiting ? { state: 'pending' } : { state: 'unavailable' };
}

function moveFocus(event: KeyboardEvent<HTMLDivElement>): void {
    const keys: Readonly<Record<string, number>> = { ArrowDown: 1, ArrowUp: -1 };
    const options: HTMLElement[] = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role="option"]'));
    const current: number = options.indexOf(document.activeElement as HTMLElement);
    const edges: Readonly<Record<string, number>> = { Home: 0, End: options.length - 1 };
    const edge: number | undefined = edges[event.key];
    const step: number | undefined = keys[event.key];
    const target: number | undefined = edge ?? (step === undefined ? undefined : Math.min(Math.max(current + step, 0), options.length - 1));
    if (target !== undefined) {
        event.preventDefault();
        options[target]?.focus();
    }
}

function useFocusSearch(container: RefObject<HTMLDivElement | null>): void {
    useEffect((): void => {
        container.current?.querySelector<HTMLInputElement>('input')?.focus();
    }, [container]);
}

interface SearchStatusProps {
    readonly search: UseQueryResult<CatalogSearchResponse>;
    readonly count: number;
    readonly group: CatalogGroup;
}

function SearchStatus({ search, count, group }: SearchStatusProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const searching: boolean = search.isFetching && search.data === undefined;
    const empty: boolean = search.isSuccess && count === 0;
    const emptyKey: 'search.empty' | 'search.emptyFunds' = group === 'fundos' ? 'search.emptyFunds' : 'search.empty';
    return (
        <p role="status" aria-live="polite" className={empty || searching ? 'text-sm text-content-muted' : 'sr-only'}>
            {searching ? t('search.loading') : null}
            {empty ? t(emptyKey) : null}
            {search.isSuccess && count > 0 ? t('search.found', { count }) : null}
        </p>
    );
}

interface Results {
    readonly search: UseQueryResult<CatalogSearchResponse>;
    readonly assets: readonly CatalogAsset[];
    readonly book: QuoteBook;
    readonly term: string;
}

function useResults(group: CatalogGroup, query: string): Results {
    const debounced: string = useDebouncedValue(query.trim(), SEARCH_DEBOUNCE_MS);
    const search: UseQueryResult<CatalogSearchResponse> = useCatalogSearch({ group, q: catalogSearchTerm(group, debounced) });
    const assets: readonly CatalogAsset[] = search.data?.data ?? [];
    const book: QuoteBook = useQuotes(assets.map((asset: CatalogAsset): string => asset.id));
    return { search, assets, book, term: debounced };
}

function FundsNotice(): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    return (
        <p className="flex items-start gap-2 rounded-control bg-info/10 p-3 text-xs text-content">
            <Info className="mt-px size-4 shrink-0 text-info" aria-hidden="true" />
            {t('search.fundsNotice')}
        </p>
    );
}

function ResultSkeleton(): ReactElement {
    return (
        <div className="flex flex-col gap-2" aria-hidden="true">
            {SKELETON_ROWS.map((row: number): ReactElement => (
                <Skeleton key={row} className="h-14 w-full" />
            ))}
        </div>
    );
}

interface ResultListProps extends Pick<AssetSearchProps, 'pickedId' | 'heldAssetIds' | 'classes' | 'onPick'> {
    readonly results: Results;
}

function ResultList({ results, pickedId, heldAssetIds, classes, onPick }: ResultListProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const locale: SupportedLocale = useLocale();
    const { assets, book, search }: Results = results;
    const tabbable: string | undefined = assets.find((asset: CatalogAsset): boolean => asset.id === pickedId)?.id ?? assets[0]?.id;
    return (
        <div
            role="listbox"
            tabIndex={-1}
            aria-label={t('search.resultsLabel')}
            aria-busy={search.isFetching}
            onKeyDown={moveFocus}
            className="flex flex-col gap-2"
        >
            {assets.map((asset: CatalogAsset): ReactElement => (
                <AssetResultItem
                    key={asset.id}
                    asset={asset}
                    colorKey={colorKeyForClassKey(classes, asset.suggestedClassKey)}
                    price={priceOf(asset, book, locale)}
                    selected={asset.id === pickedId}
                    held={heldAssetIds.has(asset.id)}
                    tabIndex={asset.id === tabbable ? 0 : -1}
                    onPick={onPick}
                />
            ))}
        </div>
    );
}

interface RegisterOfferProps {
    readonly group: CatalogGroup;
    readonly results: Results;
    readonly onRegister: ((draft: RegisterDraft) => void) | undefined;
}

function RegisterOffer({ group, results, onRegister }: RegisterOfferProps): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const { search, assets, term }: Results = results;
    const settled: boolean = search.isSuccess && !search.isPlaceholderData;
    if (onRegister === undefined || registerSpecOf(group) === null || !settled || !offersRegistration(term, assets)) {
        return null;
    }
    return (
        <button
            type="button"
            onClick={(): void => {
                onRegister(registerDraft(term));
            }}
            className="flex w-full items-center gap-2 rounded-control border border-dashed border-border-strong p-2.5 text-left text-sm font-semibold text-accent-strong transition-colors hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-accent/30 focus-visible:outline-none"
        >
            <Plus className="size-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 truncate">{t('register.offer', { text: registerOfferText(term) })}</span>
        </button>
    );
}

export function AssetSearch({
    group,
    typeName,
    query,
    onQueryChange,
    pickedId,
    heldAssetIds,
    classes,
    onPick,
    onRegister
}: AssetSearchProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const container: RefObject<HTMLDivElement | null> = useRef<HTMLDivElement | null>(null);
    useFocusSearch(container);
    const results: Results = useResults(group, query);
    return (
        <div ref={container} className="flex flex-col gap-3">
            <SearchInput
                value={query}
                onChange={onQueryChange}
                placeholder={t(group === 'fundos' ? 'search.placeholderFunds' : 'search.placeholder')}
                label={t('search.label', { type: typeName })}
            />
            {group === 'fundos' ? <FundsNotice /> : null}
            <SearchStatus search={results.search} count={results.assets.length} group={group} />
            {results.search.isError ? <Alert tone="caution" title={t('search.failed')} /> : null}
            {results.search.isPending ? <ResultSkeleton /> : null}
            <ResultList results={results} pickedId={pickedId} heldAssetIds={heldAssetIds} classes={classes} onPick={onPick} />
            <RegisterOffer group={group} results={results} onRegister={onRegister} />
            <CatalogSourceNote group={group} />
        </div>
    );
}
