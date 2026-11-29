import { describe, expect, it } from 'vitest';
import { BITCOIN, catalogAsset } from '../../../../../test/fixtures/assets';
import type { PositionFormInput } from '../schemas/position.schema';
import { todayPriceInput } from './use-today-price-saver';

const TODAY: string = '2026-11-29';

function input(overrides: Partial<PositionFormInput> = {}): PositionFormInput {
    return { quantity: '1', averagePrice: '', classId: 'c', holder: 'all', todayPrice: '', todayPriceCurrency: 'USD', ...overrides };
}

describe('todayPriceInput', () => {
    it('monta o preço de hoje de cripto ou EUA com a data de hoje', () => {
        expect(todayPriceInput(BITCOIN, input({ todayPrice: ' 500.000,00 ', todayPriceCurrency: 'BRL' }), TODAY)).toEqual({
            assetId: 'asset-btc',
            body: { price: '500000.00', currency: 'BRL', priceDate: TODAY }
        });
    });

    it('não envia nada sem preço ou para ativo da B3', () => {
        expect(todayPriceInput(BITCOIN, input(), TODAY)).toBeNull();
        expect(todayPriceInput(catalogAsset(), input({ todayPrice: '10' }), TODAY)).toBeNull();
    });
});
