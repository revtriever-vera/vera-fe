import type { HoldingView } from '../../types';
import type { CatalogAsset, CatalogKind } from '../../assets/types';
import type { ContributionPick } from './use-contribution-flow';

export interface AssetOption {
    readonly key: string;
    readonly held: boolean;
    readonly kind: CatalogKind | null;
    readonly pick: ContributionPick;
}

function isBuyPosition(holding: HoldingView): holding is HoldingView & { assetId: string } {
    return !holding.declared && holding.kind === 'position' && holding.assetId !== null;
}

function heldPick(holding: HoldingView, assetId: string): ContributionPick {
    return {
        assetId,
        symbol: holding.symbol,
        name: holding.name,
        typeGroup: holding.typeGroup,
        quantityDecimals: holding.quantityDecimals ?? 0,
        assetCurrency: holding.nativeCurrency,
        positionId: holding.id,
        heldQuantity: holding.quantity,
        heldValueMinor: holding.valueMinor,
        unitPrice: holding.unitPrice,
        priceCurrency: holding.priceCurrency
    };
}

export function heldPositionsById(holdings: readonly HoldingView[]): ReadonlyMap<string, HoldingView> {
    const byAsset: Map<string, HoldingView> = new Map<string, HoldingView>();
    for (const holding of holdings) {
        if (isBuyPosition(holding)) {
            byAsset.set(holding.assetId, holding);
        }
    }
    return byAsset;
}

export function heldOptions(holdings: readonly HoldingView[], classId: string, typeGroup: string | null = null): readonly AssetOption[] {
    return holdings.flatMap((holding: HoldingView): readonly AssetOption[] => {
        const fits: boolean = holding.classId === classId && (typeGroup === null || holding.typeGroup === typeGroup);
        if (!fits || !isBuyPosition(holding)) {
            return [];
        }
        return [{ key: `held:${holding.id}`, held: true, kind: null, pick: heldPick(holding, holding.assetId) }];
    });
}

function catalogPick(asset: CatalogAsset, holding: HoldingView | undefined): ContributionPick {
    return holding === undefined
        ? {
              assetId: asset.id,
              symbol: asset.symbol,
              name: asset.name,
              typeGroup: asset.typeGroup,
              quantityDecimals: asset.quantityDecimals,
              assetCurrency: asset.currency,
              positionId: null,
              heldQuantity: null,
              heldValueMinor: null,
              unitPrice: null,
              priceCurrency: null
          }
        : heldPick(holding, asset.id);
}

export function catalogOptions(
    assets: readonly CatalogAsset[],
    held: ReadonlyMap<string, HoldingView>,
    shown: ReadonlySet<string>
): readonly AssetOption[] {
    return assets
        .filter((asset: CatalogAsset): boolean => !shown.has(asset.id))
        .map((asset: CatalogAsset): AssetOption => {
            const holding: HoldingView | undefined = held.get(asset.id);
            return { key: `catalog:${asset.id}`, held: holding !== undefined, kind: asset.kind, pick: catalogPick(asset, holding) };
        });
}

function normalized(text: string): string {
    return text
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .toLowerCase();
}

export function matchesQuery(option: AssetOption, query: string): boolean {
    const wanted: string = normalized(query.trim());
    return wanted === '' || normalized(option.pick.symbol).includes(wanted) || normalized(option.pick.name).includes(wanted);
}
