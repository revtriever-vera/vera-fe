import type { ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { catalogAsset } from '../../../../../test/fixtures/assets';
import { defaultClasses, holding } from '../../../../../test/fixtures/portfolio';
import {
    chooseType,
    fillQuantity,
    renderAddAsset,
    searchAsset,
    submitAdd,
    type AddAssetSetup
} from '../../../../../test/helpers/add-asset';
import { mockAssetsApi, problem, type AssetsApi } from '../../../../../test/helpers/assets-api';
import { server } from '../../../../../test/msw/server';
import { renderWithProviders } from '../../../../../test/render';
import { useHoldings } from '../../api/use-holdings.query';
import type { HoldingView, HoldingsResponse } from '../../types';
import { priceDateRange } from '../lib/manual-price';
import type { CatalogAsset } from '../types';
import { AddAssetModal } from './add-asset-modal';
import { HoldingsSection } from './holdings-section';

vi.mock('@/app/providers/use-role', () => ({
    useRole: (): { role: string; canEdit: boolean; isOwner: boolean } => ({ role: 'editor', canEdit: true, isOwner: false })
}));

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

const ITUB4: CatalogAsset = catalogAsset();

function aaplWithoutQuote(): HoldingView {
    return holding({
        id: 'position-aapl',
        assetId: 'asset-aapl',
        symbol: 'AAPL',
        name: 'Apple Inc.',
        market: 'US',
        typeGroup: 'acoes_eua',
        classId: 'class-acoes-eua',
        quantity: '10',
        nativeCurrency: 'USD',
        priceCurrency: 'USD',
        valueSource: 'finnhub',
        missingQuote: true,
        valueMinor: 0,
        nativeValueMinor: 0,
        unitPrice: null,
        priceDate: null
    });
}

function serveHoldings(rows: readonly HoldingView[]): void {
    server.use(http.get('*/portfolio/holdings', () => HttpResponse.json({ baseCurrency: 'BRL', asOf: TODAY, data: rows })));
}

function WalletWithModal(): ReactElement {
    const holdings: UseQueryResult<HoldingsResponse> = useHoldings();
    return (
        <>
            {holdings.data === undefined ? null : (
                <HoldingsSection holdings={holdings.data.data} classes={defaultClasses().data} baseCurrency="BRL" />
            )}
            <AddAssetModal open initialType="acoes_eua" onOpenChange={(): void => undefined} />
        </>
    );
}

async function pickAapl(user: UserEvent): Promise<void> {
    const option: HTMLElement = await searchAsset(user, 'aapl', /AAPL/);
    expect(await within(option).findByText('sem cotação')).toBeInTheDocument();
    expect(within(option).queryByText('buscando preço…')).toBeNull();
    await user.click(option);
    await fillQuantity(user, '10');
}

describe('preço de hoje no cadastro de ativo dos EUA sem cotação', () => {
    it('mostra "Preço de hoje (opcional)" no lugar de buscando preço e salva a posição antes do preço', async () => {
        const api: AssetsApi = mockAssetsApi({ assets: [AAPL], pending: ['asset-aapl'] });
        const setup: AddAssetSetup = renderAddAsset();
        await chooseType(setup.user, 'Ações americanas');
        await pickAapl(setup.user);

        expect(screen.getByRole('textbox', { name: 'Preço de hoje (opcional)' })).toBeInTheDocument();
        expect(screen.getByText('Sem preço, o ativo fica fora do total até você informar')).toBeInTheDocument();
        expect(screen.queryByText('Ainda sem cotação. O valor oficial aparece depois de salvar.')).toBeNull();
        await setup.user.type(screen.getByRole('textbox', { name: 'Preço de hoje (opcional)' }), '200');
        expect(await screen.findByText('R$ 10.840,00')).toBeInTheDocument();
        await submitAdd(setup.user);

        await waitFor(() => {
            expect(api.writes).toEqual(['POST /positions', 'PUT /manual-prices/asset-aapl']);
        });
        expect(api.manualPriceBodies).toEqual([{ assetId: 'asset-aapl', body: { price: '200', currency: 'USD', priceDate: TODAY } }]);
        expect(await screen.findByText('AAPL adicionado em Ações EUA')).toBeInTheDocument();
    });

    it('sem o preço de hoje, só a posição é salva', async () => {
        const api: AssetsApi = mockAssetsApi({ assets: [AAPL] });
        const setup: AddAssetSetup = renderAddAsset();
        await chooseType(setup.user, 'Ações americanas');
        await pickAapl(setup.user);
        await submitAdd(setup.user);

        await waitFor(() => {
            expect(setup.onOpenChange).toHaveBeenCalledWith(false);
        });
        expect(api.writes).toEqual(['POST /positions']);
    });

    it('o preço de hoje em reais vai com a moeda BRL', async () => {
        const api: AssetsApi = mockAssetsApi({ assets: [AAPL] });
        const setup: AddAssetSetup = renderAddAsset();
        await chooseType(setup.user, 'Ações americanas');
        await pickAapl(setup.user);
        await setup.user.click(screen.getByRole('radio', { name: 'R$' }));
        expect(screen.getByText('A Vera converte para US$ pela PTAX do dia.')).toBeInTheDocument();
        await setup.user.type(screen.getByRole('textbox', { name: 'Preço de hoje (opcional)' }), '1.084,00');
        expect(await screen.findByText('R$ 10.840,00')).toBeInTheDocument();
        await submitAdd(setup.user);

        await waitFor(() => {
            expect(api.manualPriceBodies).toEqual([
                { assetId: 'asset-aapl', body: { price: '1084.00', currency: 'BRL', priceDate: TODAY } }
            ]);
        });
    });

    it('se o preço falha, a posição fica salva, o modal avisa e a linha mostra Informar preço', async () => {
        const api: AssetsApi = mockAssetsApi({ assets: [AAPL] });
        serveHoldings([]);
        server.use(
            http.post('*/positions', async ({ request }) => {
                api.positionBodies.push((await request.json()) as AssetsApi['positionBodies'][number]);
                serveHoldings([aaplWithoutQuote()]);
                return HttpResponse.json({ id: 'position-aapl', assetId: 'asset-aapl' }, { status: 201 });
            }),
            http.put('*/manual-prices/:assetId', () => problem('internal_error', 500))
        );
        const user: UserEvent = userEvent.setup();
        renderWithProviders(<WalletWithModal />);
        await pickAapl(user);
        await user.type(screen.getByRole('textbox', { name: 'Preço de hoje (opcional)' }), '200');
        await submitAdd(user);

        expect(await screen.findByText('AAPL adicionado, sem o preço de hoje')).toBeInTheDocument();
        expect(screen.getByText('Não deu para salvar o preço. Informe na linha do ativo, na carteira.')).toBeInTheDocument();
        expect(await screen.findByRole('button', { name: 'Informar preço de AAPL' })).toBeInTheDocument();
        expect(api.positionBodies).toHaveLength(1);
    });

    it('um preço de hoje inválido segura o envio', async () => {
        const api: AssetsApi = mockAssetsApi({ assets: [AAPL] });
        const setup: AddAssetSetup = renderAddAsset();
        await chooseType(setup.user, 'Ações americanas');
        await pickAapl(setup.user);
        await setup.user.type(screen.getByRole('textbox', { name: 'Preço de hoje (opcional)' }), '0');
        await submitAdd(setup.user);

        expect(await screen.findByText('Use um número maior que zero, como 230,10.')).toBeInTheDocument();
        expect(api.writes).toEqual([]);
    });
});

describe('ativo da B3 continua com o fluxo de hoje', () => {
    it('ITUB4 sem cotação mostra buscando preço, não pede o preço de hoje e não oferece cadastro', async () => {
        const api: AssetsApi = mockAssetsApi({ assets: [ITUB4], pending: ['asset-itub4'] });
        const setup: AddAssetSetup = renderAddAsset();
        await chooseType(setup.user, 'Ações brasileiras');

        expect(await screen.findByText('buscando preço…')).toBeInTheDocument();
        await setup.user.click(await screen.findByRole('option', { name: /ITUB4/ }));
        await fillQuantity(setup.user, '10');
        expect(screen.getByText('Ainda sem cotação. O valor oficial aparece depois de salvar.')).toBeInTheDocument();
        expect(screen.queryByRole('textbox', { name: 'Preço de hoje (opcional)' })).toBeNull();
        await submitAdd(setup.user);
        await waitFor(() => {
            expect(api.writes).toEqual(['POST /positions']);
        });
    });

    it('busca sem resultado em Ações brasileiras não oferece o cadastro', async () => {
        mockAssetsApi({ assets: [ITUB4] });
        const setup: AddAssetSetup = renderAddAsset();
        await chooseType(setup.user, 'Ações brasileiras');
        await setup.user.type(await screen.findByRole('searchbox'), 'zzzz');

        expect(await screen.findByText('Nada encontrado para essa busca.')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Não achou\?/ })).toBeNull();
    });
});
