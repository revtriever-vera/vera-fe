import { describe, expect, it } from 'vitest';
import { holding, manualPrice } from '../../../../../test/fixtures/portfolio';
import type { HoldingView } from '../../types';
import {
    canEnterPrice,
    hasManualPrice,
    manualPriceIndex,
    manualTotalMinor,
    priceAction,
    priceCurrencies,
    priceDateRange
} from './manual-price';

describe('canEnterPrice', () => {
    it('aceita posição da B3, dos EUA e de cripto', () => {
        expect(canEnterPrice(holding({ market: 'US' }))).toBe(true);
        expect(canEnterPrice(holding({ market: 'CRYPTO' }))).toBe(true);
        expect(canEnterPrice(holding({ market: 'B3' }))).toBe(true);
    });

    it('recusa Tesouro, fundo da CVM e renda fixa', () => {
        expect(canEnterPrice(holding({ market: 'TESOURO' }))).toBe(false);
        expect(canEnterPrice(holding({ market: 'CVM' }))).toBe(false);
        expect(canEnterPrice(holding({ kind: 'fixed_income', assetId: null, market: null }))).toBe(false);
    });
});

it('um saldo declarado não é preço manual nem pode receber cotação', () => {
    const balance: HoldingView = holding({ declared: true, valueSource: 'manual', quantity: null, unitPrice: null, assetId: 'petr' });
    expect(canEnterPrice(balance)).toBe(false);
    expect(hasManualPrice(balance, new Set(['petr']))).toBe(false);
    expect(manualTotalMinor([balance])).toBe(0);
});

describe('priceAction', () => {
    it('pede o preço de quem não tem cotação e a atualização do preço informado velho', () => {
        expect(priceAction(holding({ market: 'US', missingQuote: true }))).toBe('enter');
        expect(priceAction(holding({ market: 'US', valueSource: 'manual', stale: true }))).toBe('refresh');
    });

    it('não pede nada com cotação ou preço informado em dia', () => {
        expect(priceAction(holding({ market: 'US' }))).toBeNull();
        expect(priceAction(holding({ market: 'US', stale: true }))).toBeNull();
        expect(priceAction(holding({ market: 'US', valueSource: 'manual' }))).toBeNull();
        expect(priceAction(holding({ market: 'TESOURO', missingQuote: true }))).toBeNull();
    });
});

describe('priceCurrencies', () => {
    it('ativo em US$ aceita US$ e R$; ativo em R$ só R$', () => {
        expect(priceCurrencies(holding({ nativeCurrency: 'USD' }))).toEqual(['USD', 'BRL']);
        expect(priceCurrencies(holding({ nativeCurrency: 'BRL' }))).toEqual(['BRL']);
    });
});

describe('manualTotalMinor', () => {
    it('soma só as posições com valor vindo de preço informado', () => {
        const holdings: readonly HoldingView[] = [
            holding({ valueSource: 'manual', valueMinor: 1000 }),
            holding({ valueSource: 'manual', valueMinor: 500 }),
            holding({ valueSource: 'brapi', valueMinor: 9000 }),
            holding({ valueSource: 'manual', valueMinor: 0, missingRate: true })
        ];

        expect(manualTotalMinor(holdings)).toBe(1500);
        expect(manualTotalMinor([])).toBe(0);
    });
});

describe('hasManualPrice', () => {
    it('reconhece o preço em uso e o preço guardado atrás da cotação', () => {
        const prices: ReadonlySet<string> = new Set(manualPriceIndex([manualPrice({ assetId: 'asset-1' })]).keys());

        expect(hasManualPrice(holding({ valueSource: 'manual', assetId: 'other' }), new Set())).toBe(true);
        expect(hasManualPrice(holding({ assetId: 'asset-1' }), prices)).toBe(true);
        expect(hasManualPrice(holding({ assetId: 'asset-2' }), prices)).toBe(false);
        expect(hasManualPrice(holding({ assetId: null }), prices)).toBe(false);
    });
});

describe('priceDateRange', () => {
    it('vai de 365 dias atrás até hoje', () => {
        expect(priceDateRange(new Date(2026, 10, 28, 15))).toEqual({ min: '2025-11-28', max: '2026-11-28' });
    });
});
