import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { AnyRouter } from '@tanstack/react-router';
import { sessionIdentity } from '../../../test/fixtures/auth';
import { emptyHoldings, holding } from '../../../test/fixtures/portfolio';
import { catalogAsset, quote } from '../../../test/fixtures/assets';
import { installContributeModalApi, type ContributeModalApi } from '../../../test/helpers/contribute-modal-api';
import { signedInHandlers } from '../../../test/msw/handlers/auth.handlers';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';
import { localTodayIso } from '@/features/portfolio/assets/lib/fixed-income-defaults';

const HOLDER: string = '3f1c2b9e-8a7d-4e6f-9b0a-1c2d3e4f5a6b';

function plain(element: HTMLElement): string {
    return (element.textContent ?? '').replace(/\u00a0/g, ' ');
}

async function openModal(amount: string = '1000'): Promise<{ readonly user: UserEvent; readonly dialog: HTMLElement }> {
    const user: UserEvent = userEvent.setup();
    renderRouterAt('/net-worth', { signedIn: true });
    const block: HTMLElement = await screen.findByRole('region', { name: 'Sua carteira × meta' });
    await user.click(await within(block).findByRole('button', { name: 'Aportar' }));
    const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Aportar' });
    await user.type(await within(dialog).findByLabelText('Quanto você vai investir?'), amount);
    return { user, dialog };
}

async function chooseClass(user: UserEvent, dialog: HTMLElement, name: RegExp): Promise<void> {
    await user.click(await within(dialog).findByRole('button', { name }));
}

describe('aportar: passo 1', () => {
    it('lista as classes da mais abaixo da meta para a que passou, com a sugestão do valor', async () => {
        installContributeModalApi();
        const { dialog } = await openModal();

        const cards: HTMLElement[] = within(within(dialog).getByRole('list', { name: 'Em qual classe?' })).getAllByRole('button');
        expect(plain(cards[0] as HTMLElement)).toContain('Renda fixa IPCA+');
        expect(plain(cards.at(-1) as HTMLElement)).toContain('Cripto');
        await waitFor(() => {
            expect(plain(within(dialog).getByRole('button', { name: /^Ações Brasil/ }))).toContain('R$ 2.193,25');
        });
        expect(within(dialog).queryByRole('button', { name: /R\$ 1\.000/ })).not.toBeInTheDocument();
    });

    it('classe acima da meta continua escolhível e avisa no passo 2', async () => {
        installContributeModalApi();
        const { user, dialog } = await openModal();

        await chooseClass(user, dialog, /^Cripto/);

        expect(await within(dialog).findByText(/Cripto já passou da meta/)).toBeInTheDocument();
        expect(within(dialog).getByText('Passo 2 de 3')).toBeInTheDocument();
    });
});

it.each(['class-acoes-br', null])('compra PETR4 sem usar o ID do saldo declarado com classe %s', async (classId) => {
    const asset: ReturnType<typeof catalogAsset> = catalogAsset({ id: 'asset-petr4', symbol: 'PETR4', name: 'Petrobras PN' });
    const api: ContributeModalApi = installContributeModalApi({ catalog: [asset], quotes: [quote(asset.id, '25.00')] });
    const balance: ReturnType<typeof holding> = holding({
        id: 'declared-petr4',
        declared: true,
        assetId: asset.id,
        symbol: asset.symbol,
        name: asset.name,
        classId,
        valueSource: 'manual',
        quantity: null,
        unitPrice: null
    });
    server.use(http.get('*/portfolio/holdings', () => HttpResponse.json({ ...emptyHoldings(), data: [balance] })));
    const { user, dialog } = await openModal();
    await chooseClass(user, dialog, /^Ações Brasil/);
    await user.type(await within(dialog).findByRole('searchbox', { name: 'Buscar em Ações Brasil' }), 'PETR4');
    await user.click(await within(dialog).findByRole('option', { name: /^PETR4/ }));
    const quantity: HTMLElement = await within(dialog).findByRole('textbox', { name: 'Quantidade' });
    await user.clear(quantity);
    await user.type(quantity, '10');
    await user.click(within(dialog).getByRole('button', { name: 'Registrar aporte' }));
    await waitFor(() => {
        expect(api.writes).toHaveLength(1);
    });
    expect(api.writes[0]?.body).not.toHaveProperty('positionId');
    expect(api.writes[0]).toMatchObject({
        path: '/positions/buys',
        body: { assetId: asset.id, classId: 'class-acoes-br', quantity: '10' }
    });
});

describe('aportar: ativo com cotação', () => {
    it('reforça um ativo da carteira com a compra na data escolhida e oferece o que sobrou', async () => {
        const api: ContributeModalApi = installContributeModalApi();
        const { user, dialog } = await openModal();
        await chooseClass(user, dialog, /^Ações Brasil/);

        await user.click(await within(dialog).findByRole('option', { name: /^ITUB4/ }));
        expect(await within(dialog).findByRole('heading', { name: 'Confirmar aporte' })).toBeInTheDocument();
        expect(within(dialog).getByRole('textbox', { name: 'Quantidade' })).toHaveValue('26');
        expect(plain(within(dialog).getByText(/^≈ 26 cotas/))).toBe('≈ 26 cotas × R$ 37,80 = R$ 982,80 · sobram R$ 17,20 do valor');
        const date: HTMLElement = within(dialog).getByRole('textbox', { name: 'Data do aporte' });
        await user.clear(date);
        await user.type(date, '03/11/2026');
        await user.click(within(dialog).getByRole('button', { name: 'Registrar aporte' }));

        await waitFor(() => {
            expect(api.writes).toEqual([
                {
                    method: 'POST',
                    path: '/positions/buys',
                    body: { assetId: 'asset-itub4', positionId: 'itub4', tradeDate: '2026-11-03', quantity: '26', unitPrice: '37.80' }
                }
            ]);
        });
        expect(await screen.findByText('Aporte registrado: R$ 982,80 em ITUB4')).toBeInTheDocument();
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: /^Faltam R\$\s17,20 deste aporte\. Continuar$/ }));
        expect(await screen.findByLabelText('Quanto você vai investir?')).toHaveValue('17,20');
    });

    it('busca no catálogo, cria a posição na classe e liga valor, preço e quantidade', async () => {
        const bbas: ReturnType<typeof catalogAsset> = catalogAsset({ id: 'asset-bbas3', symbol: 'BBAS3', name: 'Banco do Brasil ON' });
        const api: ContributeModalApi = installContributeModalApi({ catalog: [bbas], quotes: [quote('asset-bbas3', '27.35')] });
        const { user, dialog } = await openModal();
        await chooseClass(user, dialog, /^Ações Brasil/);
        await user.type(await within(dialog).findByRole('searchbox', { name: 'Buscar em Ações Brasil' }), 'BBAS');

        await user.click(await within(dialog).findByRole('option', { name: /^BBAS3/ }));
        const quantity: HTMLElement = await within(dialog).findByRole('textbox', { name: 'Quantidade' });
        expect(quantity).toHaveValue('36');
        await user.clear(quantity);
        await user.type(quantity, '10');
        expect(within(dialog).getByLabelText('Valor do aporte')).toHaveValue('273,50');
        expect(within(dialog).getByRole('textbox', { name: 'Data do aporte' })).toHaveValue(localTodayIso().split('-').reverse().join('/'));
        await user.click(within(dialog).getByRole('button', { name: 'Registrar aporte' }));

        await waitFor(() => {
            expect(api.writes).toEqual([
                {
                    method: 'POST',
                    path: '/positions/buys',
                    body: {
                        assetId: 'asset-bbas3',
                        tradeDate: localTodayIso(),
                        quantity: '10',
                        unitPrice: '27.35',
                        classId: 'class-acoes-br',
                        holderUserId: null
                    }
                }
            ]);
        });
        expect(await screen.findByText('Aporte registrado: R$ 273,50 em BBAS3')).toBeInTheDocument();
    });

    it('quantidade fracionada num ativo de B3 mostra o erro e não registra', async () => {
        const api: ContributeModalApi = installContributeModalApi();
        const { user, dialog } = await openModal();
        await chooseClass(user, dialog, /^Ações Brasil/);
        await user.click(await within(dialog).findByRole('option', { name: /^WEGE3/ }));
        const quantity: HTMLElement = await within(dialog).findByRole('textbox', { name: 'Quantidade' });

        await user.clear(quantity);
        await user.type(quantity, '1,5');
        await user.click(within(dialog).getByRole('button', { name: 'Registrar aporte' }));

        expect(await within(dialog).findByText('Este ativo só aceita quantidades inteiras.')).toBeInTheDocument();
        expect(api.writes).toEqual([]);
    });
});

describe('aportar: renda fixa', () => {
    it('título de banco: emissor pela lista com busca, nome automático e registro direto', async () => {
        const api: ContributeModalApi = installContributeModalApi();
        const { user, dialog } = await openModal();
        await chooseClass(user, dialog, /^Renda fixa IPCA\+/);

        await user.click(await within(dialog).findByRole('combobox', { name: 'Emissor' }));
        await user.type(within(dialog).getByRole('combobox', { name: 'Buscar emissor' }), 'xp');
        await within(dialog).findByRole('option', { name: /Banco XP/ });
        await user.keyboard('{Enter}');
        expect(within(dialog).getByRole('combobox', { name: 'Emissor' })).toHaveTextContent('Banco XP');
        expect(within(dialog).getByRole('textbox', { name: 'Nome do título' })).toHaveValue('CDB Banco XP');
        expect(within(dialog).getByText('Sugerido pela classe Renda fixa IPCA+.')).toBeInTheDocument();
        await user.type(within(dialog).getByRole('textbox', { name: 'Vencimento' }), '01012035');
        await user.click(within(dialog).getByRole('button', { name: 'Registrar aporte' }));

        await waitFor(() => {
            expect(api.writes).toHaveLength(1);
        });
        expect(api.writes[0]).toMatchObject({
            path: '/fixed-income/titles',
            body: {
                kind: 'cdb',
                indexer: 'ipca_plus',
                issuerId: 'banco-xp',
                name: 'CDB Banco XP',
                appliedMinor: 100000,
                classId: 'class-rf-ipca'
            }
        });
        expect(await screen.findByText('Aporte registrado: R$ 1.000,00 em CDB Banco XP')).toBeInTheDocument();
    });

    it('Tesouro: reforço só dos títulos do Tesouro e a lista do Tesouro leva à confirmação', async () => {
        const selic: ReturnType<typeof catalogAsset> = catalogAsset({
            id: 'asset-selic-2031',
            symbol: 'Tesouro Selic 2031',
            name: 'Tesouro Selic 2031',
            kind: 'treasury',
            typeGroup: 'tesouro',
            suggestedClassKey: 'rf_pos',
            quantityDecimals: 2
        });
        const ipca: ReturnType<typeof catalogAsset> = {
            ...selic,
            id: 'asset-ipca-2045',
            symbol: 'Tesouro IPCA+ 2045',
            suggestedClassKey: 'rf_ipca'
        };
        installContributeModalApi({ catalog: [selic, ipca], quotes: [quote('asset-selic-2031', '15980')] });
        const { user, dialog } = await openModal();
        await chooseClass(user, dialog, /^Renda fixa pós/);

        const held: HTMLElement = await within(dialog).findByRole('listbox', { name: 'Reforçar um título que já tenho' });
        expect(within(held).getAllByRole('option').map(plain)).toEqual([expect.stringContaining('Tesouro Selic 2029')]);
        await user.click(within(dialog).getByRole('radio', { name: 'Tesouro Direto' }));
        await user.click(await within(dialog).findByRole('option', { name: /^Tesouro Selic 2031/ }));

        expect(within(dialog).queryByRole('option', { name: /IPCA\+ 2045/ })).not.toBeInTheDocument();
        expect(await within(dialog).findByRole('heading', { name: 'Confirmar aporte' })).toBeInTheDocument();
        expect(await within(dialog).findByRole('textbox', { name: 'Quantidade' })).toHaveValue('0,06');
    });
});

describe('aportar: fechar e entrar', () => {
    it('Esc depois de digitar pergunta se descarta', async () => {
        installContributeModalApi();
        const { user, dialog } = await openModal();
        await chooseClass(user, dialog, /^Ações Brasil/);
        await user.type(await within(dialog).findByRole('searchbox', { name: 'Buscar em Ações Brasil' }), 'IT');

        await user.keyboard('{Escape}');
        expect(await within(dialog).findByText('Descartar o que você preencheu?')).toBeInTheDocument();
        await user.click(within(dialog).getByRole('button', { name: 'Continuar editando' }));
        expect(within(dialog).queryByText('Descartar o que você preencheu?')).not.toBeInTheDocument();

        await user.keyboard('{Escape}');
        await user.click(await within(dialog).findByRole('button', { name: 'Descartar' }));
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('/portfolio/contribution leva à Visão geral com o titular e abre o aporte com o valor', async () => {
        installContributeModalApi();
        const router: AnyRouter = renderRouterAt(`/portfolio/contribution?amount=500&holder=${HOLDER}`, { signedIn: true });

        expect(await screen.findByLabelText('Quanto você vai investir?')).toHaveValue('500,00');
        expect(screen.getByRole('dialog', { name: 'Aportar' })).toBeInTheDocument();
        expect(router.state.location.pathname).toBe('/net-worth');
        expect(router.state.location.search).toMatchObject({ holder: HOLDER });
    });

    it('quem só vê a conta não tem Aportar nem Ajustar metas', async () => {
        installContributeModalApi();
        server.use(
            http.get('*/auth/me', (): Response => HttpResponse.json(sessionIdentity({ role: 'viewer' }))),
            ...signedInHandlers()
        );
        renderRouterAt('/net-worth?open=contribute');

        const block: HTMLElement = await screen.findByRole('region', { name: 'Sua carteira × meta' });
        await within(block).findByText(/Maior desvio/);
        expect(within(block).queryByRole('button', { name: 'Aportar' })).not.toBeInTheDocument();
        expect(within(block).queryByRole('button', { name: 'Ajustar metas' })).not.toBeInTheDocument();
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
});
