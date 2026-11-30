import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { sessionIdentity } from '../../../test/fixtures/auth';
import { member, membersList } from '../../../test/fixtures/members';
import { apartment, mortgage, netWorthItem, netWorthOverview, overviewWith } from '../../../test/fixtures/net-worth';
import { signedInHandlers } from '../../../test/msw/handlers/auth.handlers';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

type Role = 'owner' | 'editor' | 'viewer';

function openAs(role: Role, modules: { portfolio: boolean; spending: boolean } = { portfolio: true, spending: true }): void {
    server.use(
        http.get('*/auth/me', (): Response => HttpResponse.json(sessionIdentity({ role, modules }))),
        ...signedInHandlers()
    );
    renderRouterAt('/net-worth');
}

function alone(): void {
    server.use(http.get('*/members', (): Response => HttpResponse.json(membersList({ members: [member()], invites: [] }))));
}

function serve(body: ReturnType<typeof netWorthOverview>): void {
    server.use(http.get('*/net-worth', (): Response => HttpResponse.json(body)));
}

function plainText(element: HTMLElement): string {
    return (element.textContent ?? '').replace(/\u00a0/g, ' ');
}

async function section(name: string): Promise<HTMLElement> {
    return screen.findByRole('region', { name });
}

const LIST: string = 'Bens e dívidas';

function rows(region: HTMLElement): string[] {
    return within(within(region).getByRole('list', { name: LIST }))
        .getAllByRole('listitem')
        .map((row: HTMLElement): string => plainText(row));
}

describe('patrimônio: bens e dívidas', () => {
    it('uma lista só, com ícone, nome e valor; a dívida em vermelho com sinal de menos', async () => {
        alone();
        serve(overviewWith([netWorthItem(), apartment(), mortgage()]));
        openAs('owner');

        const summary: HTMLElement = await section('Quanto você tem');
        expect(plainText(summary)).toContain('Com R$ 250.000,00 em dívidas, seu patrimônio líquido é R$ 215.000,00.');
        const list: HTMLElement = await section(LIST);
        expect(rows(list)).toEqual(['FGTSR$ 25.000,00', 'ApartamentoR$ 400.000,00', 'Financiamento do imóvel-R$ 250.000,00']);
        expect(within(list).getByText('-R$ 250.000,00')).toHaveClass('text-critical');
        expect(within(list).queryByText('Investimentos')).not.toBeInTheDocument();
        expect(within(list).queryByText(/informado em/)).not.toBeInTheDocument();
    });

    it('o Adicionar fica no título da lista, não no topo da página', async () => {
        alone();
        serve(overviewWith([netWorthItem()]));
        openAs('owner');
        const list: HTMLElement = await section(LIST);

        expect(within(list).getByRole('button', { name: 'Adicionar' })).toBeInTheDocument();
        expect(screen.getAllByRole('button', { name: 'Adicionar' })).toHaveLength(1);
    });

    it('clicar na linha abre a edição do item', async () => {
        const user: UserEvent = userEvent.setup();
        alone();
        serve(overviewWith([apartment()]));
        openAs('owner');
        const list: HTMLElement = await section(LIST);

        await user.click(within(list).getByRole('button', { name: /^Apartamento/ }));

        expect(await screen.findByRole('dialog')).toBeInTheDocument();
    });

    it('marca o valor velho com há quantos meses', async () => {
        alone();
        serve(overviewWith([netWorthItem({ valueDate: '2026-07-20', stale: true })]));
        openAs('owner');
        expect(await screen.findByText('atualizado há 4 meses')).toBeInTheDocument();
    });

    it('com duas pessoas, diz de quem é cada item', async () => {
        serve(overviewWith([netWorthItem({ holderUserId: '00000000-0000-4000-8000-000000000002' }), apartment()]));
        openAs('owner');
        const list: HTMLElement = await section(LIST);
        expect(within(list).getByText('Ana Souza')).toBeInTheDocument();
        expect(within(list).getByText('Conta toda')).toBeInTheDocument();
    });

    it('guarda os encerrados atrás de um link no fim', async () => {
        const user: UserEvent = userEvent.setup();
        alone();
        serve(overviewWith([netWorthItem(), apartment({ name: 'Casa antiga', endedOn: '2026-11-01' })]));
        openAs('owner');
        const toggle: HTMLElement = await screen.findByRole('button', { name: 'Ver encerrado (1)' });
        expect(screen.getByText('Casa antiga')).not.toBeVisible();
        await user.click(toggle);
        expect(screen.getByText('Casa antiga')).toBeVisible();
        expect(screen.getByText('encerrado em 01/11/2026')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Ocultar encerrado (1)' })).toBeInTheDocument();
    });
});

describe('patrimônio: estados', () => {
    it('sem itens, só o título com Adicionar e uma frase, sem atalhos', async () => {
        alone();
        openAs('owner');
        const list: HTMLElement = await section(LIST);
        expect(
            within(list).getByText('Imóvel, carro, FGTS, financiamentos: adicione para ver seu patrimônio completo.')
        ).toBeInTheDocument();
        expect(within(list).getByRole('button', { name: 'Adicionar' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'FGTS' })).not.toBeInTheDocument();
    });

    it('o Leitor vê tudo, sem Adicionar, sem editar e sem o menu da linha', async () => {
        alone();
        serve(overviewWith([netWorthItem({ stale: true, valueDate: '2026-07-20' }), mortgage()]));
        openAs('viewer');
        const list: HTMLElement = await section(LIST);
        expect(screen.getByText('atualizado há 4 meses')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Adicionar' })).not.toBeInTheDocument();
        expect(within(within(list).getByRole('list', { name: LIST })).queryByRole('button')).not.toBeInTheDocument();
    });

    it('o Leitor sem itens vê a frase', async () => {
        alone();
        openAs('viewer');
        expect(await screen.findByText('Nenhum bem ou dívida informado ainda.')).toBeInTheDocument();
    });

    it('numa API sem a rota, mostra o erro e deixa tentar de novo', async () => {
        alone();
        server.use(
            http.get('*/net-worth', (): Response =>
                HttpResponse.json(
                    { type: 'about:blank', title: 'Not Found', status: 404, detail: 'Cannot GET /net-worth', requestId: 'r1' },
                    { status: 404 }
                )
            )
        );
        openAs('owner');
        expect(await screen.findByText('Não deu para carregar o patrimônio.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Visão geral' })).toBeInTheDocument();
    });
});

describe('patrimônio: menu', () => {
    it.each([
        ['os dois módulos', { portfolio: true, spending: true }],
        ['só Investimentos', { portfolio: true, spending: false }],
        ['só Gastos', { portfolio: false, spending: true }]
    ])('mostra Patrimônio no topo do menu com %s', async (_label: string, modules: { portfolio: boolean; spending: boolean }) => {
        alone();
        openAs('owner', modules);
        const nav: HTMLElement = await screen.findByRole('navigation', { name: 'Navegação principal' });
        const first: HTMLElement | undefined = within(nav).getAllByRole('link')[0];
        expect(first).toHaveTextContent('Patrimônio');
        expect(first).toHaveAttribute('href', '/net-worth');
    });
});
