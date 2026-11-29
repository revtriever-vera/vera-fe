import { describe, expect, it } from 'vitest';
import { ApiError } from '@/shared/lib/api/api-error';
import { BITCOIN, catalogAsset } from '../../../../../test/fixtures/assets';
import type { CatalogAsset } from '../types';
import {
    conflictAssetId,
    isTicker,
    offersRegistration,
    pricedByPerson,
    registerDraft,
    registerOfferText,
    registerSpecOf
} from './own-asset';

function apiError(type: string, meta?: Record<string, unknown>): ApiError {
    return new ApiError({ type, title: type, status: 409, detail: type, requestId: null, ...(meta === undefined ? {} : { meta }) });
}

describe('registerSpecOf', () => {
    it('só EUA, REITs e cripto aceitam cadastro, com o tipo padrão do grupo', () => {
        expect(registerSpecOf('acoes_eua')).toEqual({ market: 'US', kinds: ['stock', 'etf', 'reit'], defaultKind: 'stock' });
        expect(registerSpecOf('reits')?.defaultKind).toBe('reit');
        expect(registerSpecOf('cripto')).toEqual({ market: 'CRYPTO', kinds: ['crypto'], defaultKind: 'crypto' });
        expect(registerSpecOf('acoes_br')).toBeNull();
        expect(registerSpecOf('fii')).toBeNull();
        expect(registerSpecOf('tesouro')).toBeNull();
        expect(registerSpecOf('fundos')).toBeNull();
    });
});

describe('ticker', () => {
    it('aceita até 12 letras, números, ponto e hífen, sem diferenciar caixa', () => {
        expect(isTicker('brk.b')).toBe(true);
        expect(isTicker(' BTC-2 ')).toBe(true);
        expect(isTicker('ABCDEFGHIJKL')).toBe(true);
        expect(isTicker('ABCDEFGHIJKLM')).toBe(false);
        expect(isTicker('Teste Corp')).toBe(false);
        expect(isTicker('')).toBe(false);
    });

    it('o rascunho põe o texto no ticker ou, quando não cabe, no nome', () => {
        expect(registerDraft(' zzzt ')).toEqual({ symbol: 'ZZZT', name: '' });
        expect(registerDraft('Teste Corp')).toEqual({ symbol: '', name: 'Teste Corp' });
        expect(registerOfferText('zzzt')).toBe('ZZZT');
        expect(registerOfferText(' Teste Corp ')).toBe('Teste Corp');
    });
});

describe('offersRegistration', () => {
    const aapl: CatalogAsset = catalogAsset({ symbol: 'AAPL' });

    it('oferece quando a busca não acha nada', () => {
        expect(offersRegistration('Teste Corp', [])).toBe(true);
        expect(offersRegistration('  ', [])).toBe(false);
    });

    it('com resultados, oferece só para um ticker que nenhum resultado tem', () => {
        expect(offersRegistration('aap', [aapl])).toBe(true);
        expect(offersRegistration('aapl', [aapl])).toBe(false);
        expect(offersRegistration('apple inc', [aapl])).toBe(false);
        expect(offersRegistration('bitcoin', [catalogAsset({ symbol: 'BTC', name: 'Bitcoin' })])).toBe(false);
    });
});

describe('pricedByPerson', () => {
    it('vale para EUA e cripto, não para B3, Tesouro ou fundos', () => {
        expect(pricedByPerson(BITCOIN)).toBe(true);
        expect(pricedByPerson({ market: 'US' })).toBe(true);
        expect(pricedByPerson({ market: 'B3' })).toBe(false);
        expect(pricedByPerson({ market: 'TESOURO' })).toBe(false);
        expect(pricedByPerson({ market: 'CVM' })).toBe(false);
    });
});

describe('conflictAssetId', () => {
    it('lê o id do ativo existente no 409 do catálogo', () => {
        expect(conflictAssetId(apiError('catalog.asset_already_in_catalog', { assetId: 'asset-o' }))).toBe('asset-o');
    });

    it('devolve null para outro erro, sem id ou fora da API', () => {
        expect(conflictAssetId(apiError('catalog.asset_already_in_catalog'))).toBeNull();
        expect(conflictAssetId(apiError('validation_failed', { assetId: 'x' }))).toBeNull();
        expect(conflictAssetId(new Error('network'))).toBeNull();
    });
});
