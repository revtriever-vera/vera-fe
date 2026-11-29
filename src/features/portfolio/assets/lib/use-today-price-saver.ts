import type { UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import type { ManualPriceView } from '../../types';
import { useSaveManualPrice, type SaveManualPriceInput } from '../api/use-manual-price.mutations';
import type { PositionFormInput } from '../schemas/position.schema';
import type { CatalogAsset } from '../types';
import { priceDateRange } from './manual-price';
import { pricedByPerson } from './own-asset';
import { parsePriceInput } from './price-input';

export interface TodayPriceSaver {
    readonly busy: boolean;
    readonly save: (asset: CatalogAsset, input: PositionFormInput) => Promise<boolean>;
}

export function todayPriceInput(asset: CatalogAsset, input: PositionFormInput, today: string): SaveManualPriceInput | null {
    const text: string = input.todayPrice.trim();
    if (text === '' || !pricedByPerson(asset)) {
        return null;
    }
    return { assetId: asset.id, body: { price: parsePriceInput(text), currency: input.todayPriceCurrency, priceDate: today } };
}

export function useTodayPriceSaver(): TodayPriceSaver {
    const mutation: UseMutationResult<ManualPriceView, ApiError, SaveManualPriceInput> = useSaveManualPrice();
    return {
        busy: mutation.isPending,
        save: async (asset: CatalogAsset, input: PositionFormInput): Promise<boolean> => {
            const request: SaveManualPriceInput | null = todayPriceInput(asset, input, priceDateRange().max);
            if (request === null) {
                return true;
            }
            try {
                await mutation.mutateAsync(request);
                return true;
            } catch {
                return false;
            }
        }
    };
}
