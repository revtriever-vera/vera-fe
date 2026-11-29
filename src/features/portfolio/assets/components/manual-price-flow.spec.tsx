import type { ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultClasses, holding, manualPrice } from '../../../../../test/fixtures/portfolio';
import { server } from '../../../../../test/msw/server';
import { renderWithProviders } from '../../../../../test/render';
import { useHoldings } from '../../api/use-holdings.query';
import type { HoldingView, HoldingsResponse, SaveManualPriceBody } from '../../types';
import { priceDateRange } from '../lib/manual-price';
import { HoldingsSection } from './holdings-section';

const role: { canEdit: boolean } = vi.hoisted((): { canEdit: boolean } => ({ canEdit: true }));

vi.mock('@/app/providers/use-role', () => ({
    useRole: (): { role: string; canEdit: boolean; isOwner: boolean } => ({
        role: role.canEdit ? 'editor' : 'viewer',
        canEdit: role.canEdit,
        isOwner: false
    })
}));

const TODAY: string = priceDateRange().max;

function aapl(overrides: Partial<HoldingView> = {}): HoldingView {
    return holding({
        id: 'position-aapl',
        assetId: 'asset-aapl',
        symbol: 'AAPL',
        name: 'Apple',
        market: 'US',
        typeGroup: 'acoes_eua',
        classId: 'class-acoes-eua',
        quantity: '10',
        nativeCurrency: 'USD',
        priceCurrency: 'USD',
        valueSource: 'finnhub',
        ...overrides
    });
}

const WITHOUT_QUOTE: Partial<HoldingView> = { missingQuote: true, valueMinor: 0, nativeValueMinor: 0, unitPrice: null, priceDate: null };
const MANUAL: Partial<HoldingView> = { valueSource: 'manual', valueMinor: 1084000, nativeValueMinor: 200000, priceDate: TODAY };

function serveHoldings(...rows: HoldingView[]): void {
    server.use(http.get('*/portfolio/holdings', (): Response => HttpResponse.json({ baseCurrency: 'BRL', asOf: TODAY, data: rows })));
}

function Harness(): ReactElement | null {
    const holdings: UseQueryResult<HoldingsResponse> = useHoldings();
    return holdings.data === undefined ? null : (
        <HoldingsSection holdings={holdings.data.data} classes={defaultClasses().data} baseCurrency="BRL" />
    );
}

async function renderSection(symbol: string = 'AAPL'): Promise<UserEvent> {
    const user: UserEvent = userEvent.setup();
    renderWithProviders(<Harness />);
    await screen.findByText(symbol);
    return user;
}

async function openForm(user: UserEvent, name: string): Promise<HTMLElement> {
    await user.click(await screen.findByRole('button', { name }));
    return screen.findByRole('dialog');
}

beforeEach((): void => {
    role.canEdit = true;
});

describe('informar o preço na carteira', () => {
    it('salva o preço de um ativo sem cotação e a linha passa a mostrar o selo com a data', async () => {
        serveHoldings(aapl(WITHOUT_QUOTE));
        const bodies: SaveManualPriceBody[] = [];
        server.use(
            http.put('*/manual-prices/:assetId', async ({ request, params }): Promise<Response> => {
                bodies.push((await request.json()) as SaveManualPriceBody);
                serveHoldings(aapl(MANUAL));
                return HttpResponse.json(manualPrice({ assetId: String(params.assetId), price: '200.00', priceDate: TODAY }));
            })
        );
        const user: UserEvent = await renderSection();

        expect(screen.queryByText('sem cotação ainda')).not.toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Informar preço de AAPL' }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Preço de AAPL' });
        expect(within(dialog).getByRole('radio', { name: 'US$' })).toHaveAttribute('aria-checked', 'true');
        await user.type(within(dialog).getByLabelText('Preço por unidade'), '200,00');
        await user.click(within(dialog).getByRole('button', { name: 'Salvar' }));

        expect(await screen.findByText(/^preço informado em \d{2}\/\d{2}$/)).toBeInTheDocument();
        expect(bodies).toEqual([{ price: '200.00', currency: 'USD', priceDate: TODAY }]);
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('aceita o preço em reais com separador de milhar', async () => {
        serveHoldings(aapl({ ...WITHOUT_QUOTE, symbol: 'BTC', market: 'CRYPTO', typeGroup: 'cripto', valueSource: 'coingecko' }));
        const bodies: SaveManualPriceBody[] = [];
        server.use(
            http.put('*/manual-prices/:assetId', async ({ request }): Promise<Response> => {
                bodies.push((await request.json()) as SaveManualPriceBody);
                return HttpResponse.json(manualPrice());
            })
        );
        const user: UserEvent = await renderSection('BTC');
        const dialog: HTMLElement = await openForm(user, 'Informar preço de BTC');
        await user.click(within(dialog).getByRole('radio', { name: 'R$' }));
        expect(within(dialog).getByText('A Vera converte para US$ pela PTAX do dia.')).toBeInTheDocument();
        await user.type(within(dialog).getByLabelText('Preço por unidade'), '500.000,00');
        await user.click(within(dialog).getByRole('button', { name: 'Salvar' }));

        await waitFor((): void => {
            expect(bodies).toEqual([{ price: '500000.00', currency: 'BRL', priceDate: TODAY }]);
        });
    });

    it('pede um preço válido antes de enviar', async () => {
        serveHoldings(aapl(WITHOUT_QUOTE));
        const user: UserEvent = await renderSection();
        await user.click(screen.getByRole('button', { name: 'Informar preço de AAPL' }));
        const dialog: HTMLElement = await screen.findByRole('dialog');
        await user.click(within(dialog).getByRole('button', { name: 'Salvar' }));

        expect(await within(dialog).findByText('Informe o preço.')).toBeInTheDocument();
        await user.type(within(dialog).getByLabelText('Preço por unidade'), '0');
        await user.click(within(dialog).getByRole('button', { name: 'Salvar' }));
        expect(await within(dialog).findByText('Use um número maior que zero, como 230,10.')).toBeInTheDocument();
    });

    it('traduz o erro da API e mantém o formulário aberto', async () => {
        serveHoldings(aapl(WITHOUT_QUOTE));
        server.use(
            http.put('*/manual-prices/:assetId', (): Response =>
                HttpResponse.json(
                    { type: 'manual-price.exchange_rate_missing', title: 'x', status: 422, detail: 'no ptax', requestId: null },
                    { status: 422 }
                )
            )
        );
        const user: UserEvent = await renderSection();
        await user.click(screen.getByRole('button', { name: 'Informar preço de AAPL' }));
        const dialog: HTMLElement = await screen.findByRole('dialog');
        await user.type(within(dialog).getByLabelText('Preço por unidade'), '200');
        await user.click(within(dialog).getByRole('button', { name: 'Salvar' }));

        expect(await screen.findByText('Ainda não há câmbio para essa data. Escolha outra data ou informe em US$.')).toBeInTheDocument();
        expect(screen.getByRole('dialog')).toBeInTheDocument();
    });
});

describe('preço informado na linha e no menu da posição', () => {
    it('Leitor vê o chip de sem cotação e não vê o botão', async () => {
        role.canEdit = false;
        serveHoldings(aapl(WITHOUT_QUOTE));
        await renderSection();

        expect(screen.getByText('sem cotação ainda')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Informar preço/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Trocar o preço/ })).not.toBeInTheDocument();
    });

    it('preço informado velho mostra o aviso e o botão Atualizar', async () => {
        serveHoldings(aapl({ ...MANUAL, stale: true }));
        await renderSection();

        expect(screen.getByText('preço desatualizado')).toBeInTheDocument();
        expect(screen.queryByText(/^cotação de/)).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Atualizar preço de AAPL' })).toBeInTheDocument();
    });

    it('preço informado em dia mostra só o selo, sem botão de atualizar', async () => {
        serveHoldings(aapl({ ...MANUAL, priceDate: '2026-11-28' }));
        await renderSection();

        expect(screen.getByText('preço informado em 28/11')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Atualizar preço/ })).not.toBeInTheDocument();
    });

    it('o menu da posição troca e apaga o preço, mesmo quando a cotação do fornecedor vence', async () => {
        serveHoldings(aapl());
        server.use(http.get('*/manual-prices', (): Response => HttpResponse.json({ data: [manualPrice({ price: '230.10' })] })));
        const deleted: string[] = [];
        server.use(
            http.delete('*/manual-prices/:assetId', ({ params }): Response => {
                deleted.push(String(params.assetId));
                return new HttpResponse(null, { status: 204 });
            })
        );
        const user: UserEvent = await renderSection();
        const dialog: HTMLElement = await openForm(user, 'Trocar o preço de AAPL');

        expect(within(dialog).getByLabelText('Preço por unidade')).toHaveValue('230,10');
        await user.click(within(dialog).getByRole('button', { name: 'Apagar preço' }));
        const confirm: HTMLElement = await screen.findByRole('dialog', { name: 'Apagar o preço de AAPL?' });
        expect(deleted).toEqual([]);
        await user.click(within(confirm).getByRole('button', { name: 'Apagar preço' }));

        await waitFor((): void => {
            expect(deleted).toEqual(['asset-aapl']);
        });
        expect(await screen.findByText('Preço de AAPL apagado')).toBeInTheDocument();
    });

    it('o atalho do print fecha o formulário e pede ao Perguntar à Vera o anexo', async () => {
        serveHoldings(aapl(WITHOUT_QUOTE));
        const requested: string[] = [];
        const listener = (event: Event): void => {
            requested.push(event.type);
        };
        window.addEventListener('vera:assistant-attachment-request', listener);
        const user: UserEvent = await renderSection();
        const dialog: HTMLElement = await openForm(user, 'Informar preço de AAPL');
        await user.click(within(dialog).getByRole('button', { name: 'Ou mande um print da corretora' }));

        expect(requested).toHaveLength(1);
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        window.removeEventListener('vera:assistant-attachment-request', listener);
    });
});
