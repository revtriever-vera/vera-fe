import { useState } from 'react';
import type { HoldingView, ManualPriceView } from '../../types';
import { useManualPrices } from '../api/use-manual-prices.query';
import { manualPriceIndex } from './manual-price';
import type { ManualPriceTarget } from './use-manual-price-form';

export interface PriceEditor {
    readonly target: ManualPriceTarget | null;
    readonly pricedAssets: ReadonlySet<string>;
    readonly open: (holding: HoldingView) => void;
    readonly close: () => void;
}

export function usePriceEditor(enabled: boolean): PriceEditor {
    const prices: readonly ManualPriceView[] = useManualPrices(enabled).data?.data ?? [];
    const index: ReadonlyMap<string, ManualPriceView> = manualPriceIndex(prices);
    const [holding, setHolding] = useState<HoldingView | null>(null);
    const assetId: string | null = holding?.assetId ?? null;
    return {
        target: holding === null || assetId === null ? null : { holding, assetId, existing: index.get(assetId) },
        pricedAssets: new Set(index.keys()),
        open: setHolding,
        close: (): void => {
            setHolding(null);
        }
    };
}
