import { ApiError } from '@/shared/lib/api/api-error';
import type { CatalogAsset, CatalogGroup, RegisterAssetKind, RegisterAssetMarket } from '../types';

export interface RegisterSpec {
    readonly market: RegisterAssetMarket;
    readonly kinds: readonly RegisterAssetKind[];
    readonly defaultKind: RegisterAssetKind;
}

export interface RegisterDraft {
    readonly symbol: string;
    readonly name: string;
}

export const MAX_TICKER_LENGTH: number = 12;
export const MAX_ASSET_NAME_LENGTH: number = 120;

const TICKER_PATTERN: RegExp = /^[A-Z0-9.-]+$/;
const CONFLICT_CODE: string = 'catalog.asset_already_in_catalog';
const US_KINDS: readonly RegisterAssetKind[] = ['stock', 'etf', 'reit'];
const PERSON_PRICED_MARKETS: ReadonlySet<string> = new Set<string>(['US', 'CRYPTO']);

const REGISTER_SPECS: Readonly<Partial<Record<CatalogGroup, RegisterSpec>>> = {
    acoes_eua: { market: 'US', kinds: US_KINDS, defaultKind: 'stock' },
    reits: { market: 'US', kinds: US_KINDS, defaultKind: 'reit' },
    cripto: { market: 'CRYPTO', kinds: ['crypto'], defaultKind: 'crypto' }
};

export function registerSpecOf(group: CatalogGroup): RegisterSpec | null {
    return REGISTER_SPECS[group] ?? null;
}

export function normalizeTicker(text: string): string {
    return text.trim().toUpperCase();
}

export function isTicker(text: string): boolean {
    const ticker: string = normalizeTicker(text);
    return ticker.length <= MAX_TICKER_LENGTH && TICKER_PATTERN.test(ticker);
}

export function registerDraft(text: string): RegisterDraft {
    return isTicker(text) ? { symbol: normalizeTicker(text), name: '' } : { symbol: '', name: text.trim() };
}

export function registerOfferText(text: string): string {
    return isTicker(text) ? normalizeTicker(text) : text.trim();
}

export function offersRegistration(text: string, assets: readonly CatalogAsset[]): boolean {
    if (text.trim() === '') {
        return false;
    }
    if (assets.length === 0) {
        return true;
    }
    const ticker: string = normalizeTicker(text);
    const term: string = text.trim().toLowerCase();
    const covered: boolean = assets.some(
        (asset: CatalogAsset): boolean => asset.symbol.toUpperCase() === ticker || asset.name.toLowerCase().includes(term)
    );
    return isTicker(text) && !covered;
}

export function pricedByPerson(asset: Pick<CatalogAsset, 'market'>): boolean {
    return PERSON_PRICED_MARKETS.has(asset.market);
}

export function conflictAssetId(error: Error): string | null {
    if (!(error instanceof ApiError) || error.problem.type !== CONFLICT_CODE) {
        return null;
    }
    const assetId: unknown = error.problem.meta?.['assetId'];
    return typeof assetId === 'string' ? assetId : null;
}
