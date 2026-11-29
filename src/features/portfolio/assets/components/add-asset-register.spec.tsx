import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { catalogAsset } from '../../../../../test/fixtures/assets';
import { chooseType, fillQuantity, renderAddAsset, submitAdd, type AddAssetSetup } from '../../../../../test/helpers/add-asset';
import { mockAssetsApi, problem, type AssetsApi } from '../../../../../test/helpers/assets-api';
import { server } from '../../../../../test/msw/server';
import { priceDateRange } from '../lib/manual-price';
import type { CatalogAsset } from '../types';

const TODAY: string = priceDateRange().max;

const AAPL: CatalogAsset = catalogAsset({
    id: 'asset-aapl',
    symbol: 'AAPL',
    name: 'Apple Inc.',
    market: 'US',
    typeGroup: 'acoes_eua',
    currency: 'USD',
    suggestedClassKey: 'acoes_eua',
    dollarExposure: true
});

const REALTY: CatalogAsset = catalogAsset({
    id: 'asset-o',
    symbol: 'O',
    name: 'Realty Income',
    market: 'US',
    kind: 'reit',
    typeGroup: 'reits',
    currency: 'USD',
    suggestedClassKey: 'reits',
    dollarExposure: true
});

async function typeSearch(setup: AddAssetSetup, term: string): Promise<void> {
    await setup.user.type(await screen.findByRole('searchbox'), term);
}

async function openRegister(setup: AddAssetSetup, type: string, term: string): Promise<HTMLElement> {
    await chooseType(setup.user, type);
    await typeSearch(setup, term);
    await setup.user.click(await screen.findByRole('button', { name: `Não achou? Cadastrar ${term.toUpperCase()}` }));
    return screen.findByRole('form', { name: 'Cadastrar um ativo novo' });
}

describe('cadastrar o ativo que não está no catálogo: cripto', () => {
    it('busca sem resultado oferece o cadastro; nome e salvar chamam POST /catalog/assets e seguem para a quantidade', async () => {
        const api: AssetsApi = mockAssetsApi();
        const setup: AddAssetSetup = renderAddAsset();
        await chooseType(setup.user, 'Criptomoedas');
        await typeSearch(setup, 'pepex');

        expect(await screen.findByText('Nada encontrado para essa busca.')).toBeInTheDocument();
        await setup.user.click(await screen.findByRole('button', { name: 'Não achou? Cadastrar PEPEX' }));
        const form: HTMLElement = await screen.findByRole('form', { name: 'Cadastrar um ativo novo' });
        expect(within(form).getByRole('textbox', { name: 'Ticker' })).toHaveValue('PEPEX');
        expect(within(form).queryByRole('group', { name: 'Tipo' })).toBeNull();
        await waitFor(() => {
            expect(within(form).getByRole('textbox', { name: 'Nome' })).toHaveFocus();
        });
        await setup.user.type(within(form).getByRole('textbox', { name: 'Nome' }), 'Pepe X');
        await setup.user.click(within(form).getByRole('button', { name: 'Cadastrar e continuar' }));

        const quantity: HTMLElement = await screen.findByRole('textbox', { name: 'Quantidade' });
        await waitFor(() => {
            expect(quantity).toHaveFocus();
        });
        expect(api.registerBodies).toEqual([{ market: 'CRYPTO', symbol: 'PEPEX', name: 'Pepe X', kind: 'crypto' }]);
        expect(screen.getByText('Pepe X')).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: 'Preço de hoje (opcional)' })).toBeInTheDocument();
    });

    it('pede o nome antes de enviar e mostra o erro da API dentro do modal', async () => {
        const api: AssetsApi = mockAssetsApi();
        server.use(http.post('*/catalog/assets', () => problem('core.too_many_attempts', 429)));
        const setup: AddAssetSetup = renderAddAsset();
        const form: HTMLElement = await openRegister(setup, 'Criptomoedas', 'pepex');
        await setup.user.click(within(form).getByRole('button', { name: 'Cadastrar e continuar' }));

        expect(await within(form).findByText('Informe o nome do ativo.')).toBeInTheDocument();
        expect(api.registerBodies).toEqual([]);
        await setup.user.type(within(form).getByRole('textbox', { name: 'Nome' }), 'Pepe X');
        await setup.user.click(within(form).getByRole('button', { name: 'Cadastrar e continuar' }));
        expect(await within(form).findByText('Você cadastrou muitos ativos na última hora. Tente de novo mais tarde.')).toBeInTheDocument();
        expect(setup.onOpenChange).not.toHaveBeenCalled();
    });
});

describe('cadastrar o ativo que não está no catálogo: EUA', () => {
    it('QA-08: ZZZT como ação, 3 cotas e preço de hoje US$ 12,00 salvam a posição e depois o preço', async () => {
        const api: AssetsApi = mockAssetsApi();
        const setup: AddAssetSetup = renderAddAsset();
        const form: HTMLElement = await openRegister(setup, 'Ações americanas', 'ZZZT');
        expect(within(form).getByRole('radio', { name: 'Ação' })).toHaveAttribute('aria-checked', 'true');
        await setup.user.type(within(form).getByRole('textbox', { name: 'Nome' }), 'Teste Corp');
        await setup.user.click(within(form).getByRole('button', { name: 'Cadastrar e continuar' }));
        await fillQuantity(setup.user, '3');
        await setup.user.type(screen.getByRole('textbox', { name: 'Preço de hoje (opcional)' }), '12,00');

        expect(await screen.findByText('R$ 195,12')).toBeInTheDocument();
        expect(screen.getByText('Pelo preço de hoje que você informou')).toBeInTheDocument();
        await submitAdd(setup.user);

        await waitFor(() => {
            expect(api.writes).toEqual(['POST /catalog/assets', 'POST /positions', 'PUT /manual-prices/own-zzzt']);
        });
        expect(api.registerBodies).toEqual([{ market: 'US', symbol: 'ZZZT', name: 'Teste Corp', kind: 'stock' }]);
        expect(api.positionBodies).toEqual([{ assetId: 'own-zzzt', quantity: '3', classId: 'class-acoes-eua' }]);
        expect(api.manualPriceBodies).toEqual([{ assetId: 'own-zzzt', body: { price: '12.00', currency: 'USD', priceDate: TODAY } }]);
        expect(await screen.findByText('ZZZT adicionado em Ações EUA')).toBeInTheDocument();
        expect(setup.onOpenChange).toHaveBeenCalledWith(false);
    });

    it('o tipo ETF vai no cadastro e deixa a classe para a pessoa escolher', async () => {
        const api: AssetsApi = mockAssetsApi();
        const setup: AddAssetSetup = renderAddAsset();
        const form: HTMLElement = await openRegister(setup, 'Ações americanas', 'ZZZE');
        await setup.user.type(within(form).getByRole('textbox', { name: 'Nome' }), 'Teste ETF');
        await setup.user.click(within(form).getByRole('radio', { name: 'ETF' }));
        await setup.user.click(within(form).getByRole('button', { name: 'Cadastrar e continuar' }));

        expect(await screen.findByRole('combobox', { name: 'Classe' })).toHaveTextContent('Escolha a classe');
        expect(api.registerBodies).toEqual([{ market: 'US', symbol: 'ZZZE', name: 'Teste ETF', kind: 'etf' }]);
    });

    it('um 409 mostra o ativo que já existe e escolher ele não cria outro', async () => {
        const api: AssetsApi = mockAssetsApi();
        let attempts: number = 0;
        server.use(
            http.post('*/catalog/assets', () => {
                attempts += 1;
                return problem('catalog.asset_already_in_catalog', 409, { assetId: 'asset-o' });
            }),
            http.get('*/catalog/assets/:id', () => HttpResponse.json(REALTY))
        );
        const setup: AddAssetSetup = renderAddAsset();
        const form: HTMLElement = await openRegister(setup, 'Ações americanas', 'o');
        await setup.user.type(within(form).getByRole('textbox', { name: 'Nome' }), 'Realty');
        await setup.user.click(within(form).getByRole('button', { name: 'Cadastrar e continuar' }));

        expect(await within(form).findByText('O já está no catálogo')).toBeInTheDocument();
        expect(within(form).getByText('Realty Income. Use o ativo que já existe para não ter dois iguais.')).toBeInTheDocument();
        await setup.user.click(within(form).getByRole('button', { name: 'Usar O' }));
        await fillQuantity(setup.user, '2');
        await submitAdd(setup.user);

        await waitFor(() => {
            expect(api.positionBodies).toEqual([{ assetId: 'asset-o', quantity: '2', classId: 'class-reits' }]);
        });
        expect(attempts).toBe(1);
        expect(api.manualPriceBodies).toEqual([]);
    });

    it('oferece o cadastro quando nenhum resultado tem o ticker exato e esconde quando tem', async () => {
        mockAssetsApi({ assets: [AAPL] });
        const setup: AddAssetSetup = renderAddAsset();
        await chooseType(setup.user, 'Ações americanas');
        await typeSearch(setup, 'aap');

        expect(await screen.findByRole('button', { name: 'Não achou? Cadastrar AAP' })).toBeInTheDocument();
        await setup.user.type(screen.getByRole('searchbox'), 'l');
        await waitFor(() => {
            expect(screen.queryByRole('button', { name: /Não achou\?/ })).toBeNull();
        });
        expect(screen.getByRole('option', { name: /AAPL/ })).toBeInTheDocument();
    });
});
