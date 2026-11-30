import { NET_WORTH_SIDE, type NetWorthItem, type NetWorthKind } from '../types';

export type AssetSliceKind = 'real_estate' | 'vehicle' | 'fgts' | 'pension' | 'other_asset';

export interface AssetSlice {
    readonly kind: AssetSliceKind;
    readonly valueMinor: number;
    readonly count: number;
    readonly lastValueDate: string;
}

export const ASSET_SLICE_ORDER: readonly AssetSliceKind[] = ['real_estate', 'vehicle', 'fgts', 'pension', 'other_asset'];

export const ASSET_SLICE_COLORS: Readonly<Record<AssetSliceKind, string>> = {
    real_estate: '--color-asset-real-estate',
    vehicle: '--color-asset-vehicle',
    fgts: '--color-asset-fgts',
    pension: '--color-asset-pension',
    other_asset: '--color-asset-other'
};

const SLICE_OF: Partial<Readonly<Record<NetWorthKind, AssetSliceKind>>> = {
    real_estate: 'real_estate',
    vehicle: 'vehicle',
    fgts: 'fgts',
    pension_pgbl: 'pension',
    pension_vgbl: 'pension',
    other_asset: 'other_asset'
};

function counts(item: NetWorthItem): boolean {
    return item.side === NET_WORTH_SIDE.asset && item.endedOn === null && item.valueMinor > 0;
}

function merge(current: AssetSlice | undefined, kind: AssetSliceKind, item: NetWorthItem): AssetSlice {
    if (current === undefined) {
        return { kind, valueMinor: item.valueMinor, count: 1, lastValueDate: item.valueDate };
    }
    return {
        kind,
        valueMinor: current.valueMinor + item.valueMinor,
        count: current.count + 1,
        lastValueDate: item.valueDate.localeCompare(current.lastValueDate) > 0 ? item.valueDate : current.lastValueDate
    };
}

export function assetSlices(items: readonly NetWorthItem[]): readonly AssetSlice[] {
    const byKind: Map<AssetSliceKind, AssetSlice> = new Map<AssetSliceKind, AssetSlice>();
    items.filter(counts).forEach((item: NetWorthItem): void => {
        const kind: AssetSliceKind = SLICE_OF[item.kind] ?? 'other_asset';
        byKind.set(kind, merge(byKind.get(kind), kind, item));
    });
    return ASSET_SLICE_ORDER.flatMap((kind: AssetSliceKind): readonly AssetSlice[] => {
        const slice: AssetSlice | undefined = byKind.get(kind);
        return slice === undefined ? [] : [slice];
    });
}
