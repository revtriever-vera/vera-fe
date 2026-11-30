import { SYSTEM_CLASS_KEYS, type AssetClassView } from '../../types';
import type { CatalogGroup, FixedIncomeIndexer } from '../../assets/types';

export type ClassPicker =
    { readonly kind: 'title'; readonly indexer: FixedIncomeIndexer } | { readonly kind: 'catalog'; readonly group: CatalogGroup | null };

const INDEXER_BY_KEY: Readonly<Partial<Record<string, FixedIncomeIndexer>>> = {
    [SYSTEM_CLASS_KEYS.fixedIncomePost]: 'cdi_percent',
    [SYSTEM_CLASS_KEYS.fixedIncomePre]: 'prefixed',
    [SYSTEM_CLASS_KEYS.fixedIncomeIpca]: 'ipca_plus'
};

const GROUP_BY_KEY: Readonly<Partial<Record<string, CatalogGroup>>> = {
    [SYSTEM_CLASS_KEYS.stocksBr]: 'acoes_br',
    [SYSTEM_CLASS_KEYS.fii]: 'fii',
    [SYSTEM_CLASS_KEYS.stocksUs]: 'acoes_eua',
    [SYSTEM_CLASS_KEYS.reits]: 'reits',
    [SYSTEM_CLASS_KEYS.crypto]: 'cripto'
};

function keysOf(assetClass: AssetClassView): readonly string[] {
    return assetClass.systemKey === null ? assetClass.aliasKeys : [assetClass.systemKey, ...assetClass.aliasKeys];
}

export function classPicker(assetClass: AssetClassView): ClassPicker {
    const keys: readonly string[] = keysOf(assetClass);
    const indexer: FixedIncomeIndexer | undefined = keys
        .map((key: string): FixedIncomeIndexer | undefined => INDEXER_BY_KEY[key])
        .find(Boolean);
    if (indexer !== undefined) {
        return { kind: 'title', indexer };
    }
    const groups: readonly CatalogGroup[] = keys.flatMap((key: string): readonly CatalogGroup[] => {
        const group: CatalogGroup | undefined = GROUP_BY_KEY[key];
        return group === undefined ? [] : [group];
    });
    return { kind: 'catalog', group: groups.length === 1 ? (groups[0] ?? null) : null };
}

export function classKeys(assetClass: AssetClassView): ReadonlySet<string> {
    return new Set<string>(keysOf(assetClass));
}
