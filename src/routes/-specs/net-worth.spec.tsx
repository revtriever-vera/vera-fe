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

describe('patrimônio: conteúdo', () => {
    it('mostra o líquido, o que tem e o que deve, com cada linha e a data', async () => {
        alone();
        serve(overviewWith([netWorthItem(), apartment(), mortgage()]));
        openAs('owner');

        const summary: HTMLElement = await section('Quanto você tem');
        expect(within(summary).getByText('R$ 215.000,00')).toBeInTheDocument();
        expect(plainText(summary)).toContain('InvestimentosR$ 40.000,00BensR$ 425.000,00DívidasR$ 250.000,00');

        const have: HTMLElement = await section('O que você tem');
        const rows: HTMLElement[] = within(have).getAllByRole('listitem');
        expect(rows.map((row: HTMLElement): string => row.textContent ?? '')).toEqual([
            expect.stringContaining('Investimentos'),
            expect.stringContaining('FGTS'),
            expect.stringContaining('Apartamento')
        ]);
        expect(within(have).getByRole('link', { name: 'Ver ativos' })).toHaveAttribute('href', '/portfolio/assets');
        expect(rows[1]).toHaveTextContent('informado em 20/11/2026');
        expect(within(await section('O que você deve')).getByText('Financiamento do imóvel')).toBeInTheDocument();
    });

    it('avisa os ativos sem cotação na linha dos investimentos', async () => {
        alone();
        serve(netWorthOverview({ investments: { included: true, valueMinor: 4000000, missingQuotes: 2 } }));
        openAs('owner');
        expect(await screen.findByText('2 ativos sem cotação ficam fora da soma.')).toBeInTheDocument();
    });

    it('sem o módulo Investimentos, não mostra a linha da carteira', async () => {
        alone();
        serve(overviewWith([netWorthItem()]));
        server.use(
            http.get('*/net-worth', (): Response =>
                HttpResponse.json({
                    ...overviewWith([netWorthItem()], 0),
                    investments: { included: false, valueMinor: 0, missingQuotes: 0 }
                })
            )
        );
        openAs('owner', { portfolio: false, spending: true });
        const have: HTMLElement = await section('O que você tem');
        expect(within(have).queryByText('Investimentos')).not.toBeInTheDocument();
        expect(within(have).getByText('FGTS')).toBeInTheDocument();
    });

    it('marca o valor velho com há quantos meses e o botão Atualizar', async () => {
        alone();
        serve(overviewWith([netWorthItem({ valueDate: '2026-07-20', stale: true })]));
        openAs('owner');
        expect(await screen.findByText('atualizado há 4 meses')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Atualizar FGTS' })).toBeInTheDocument();
    });

    it('com duas pessoas, diz de quem é cada item', async () => {
        serve(overviewWith([netWorthItem({ holderUserId: '00000000-0000-4000-8000-000000000002' }), apartment()]));
        openAs('owner');
        const have: HTMLElement = await section('O que você tem');
        expect(within(have).getByText('Ana Souza')).toBeInTheDocument();
        expect(within(have).getByText('Conta toda')).toBeInTheDocument();
    });

    it('guarda os encerrados numa lista recolhida', async () => {
        const user: UserEvent = userEvent.setup();
        alone();
        serve(overviewWith([netWorthItem(), apartment({ name: 'Casa antiga', endedOn: '2026-11-01' })]));
        openAs('owner');
        const toggle: HTMLElement = await screen.findByRole('button', { name: 'Encerrado (1)' });
        expect(screen.getByText('Casa antiga')).not.toBeVisible();
        await user.click(toggle);
        expect(screen.getByText('Casa antiga')).toBeVisible();
        expect(screen.getByText('encerrado em 01/11/2026')).toBeInTheDocument();
    });
});

describe('patrimônio: estados', () => {
    it('sem itens, mostra a frase e os tipos como atalhos', async () => {
        alone();
        openAs('owner');
        expect(await screen.findByRole('heading', { name: 'Seu patrimônio vai além dos investimentos' })).toBeInTheDocument();
        const shortcuts: HTMLElement = screen.getByRole('list', { name: 'Tipos para adicionar' });
        expect(
            within(shortcuts)
                .getAllByRole('button')
                .map((button: HTMLElement): string => button.textContent ?? '')
        ).toEqual([
            'FGTS',
            'Imóvel',
            'Carro',
            'Financiamento do imóvel',
            'Financiamento do carro',
            'Empréstimo',
            'Cartão parcelado',
            'Previdência PGBL',
            'Previdência VGBL',
            'Outro bem',
            'Outra dívida'
        ]);
        expect(within(await section('O que você tem')).getByText('Investimentos')).toBeInTheDocument();
    });

    it('o Leitor vê tudo, sem Adicionar, Atualizar nem o menu da linha', async () => {
        alone();
        serve(overviewWith([netWorthItem({ stale: true, valueDate: '2026-07-20' }), mortgage()]));
        openAs('viewer');
        await section('O que você deve');
        expect(screen.getByText('atualizado há 4 meses')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Adicionar' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Atualizar/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Ações de/ })).not.toBeInTheDocument();
    });

    it('o Leitor sem itens vê a frase sem os atalhos', async () => {
        alone();
        openAs('viewer');
        expect(await screen.findByText('Nenhum bem ou dívida informado ainda.')).toBeInTheDocument();
        expect(screen.queryByRole('list', { name: 'Tipos para adicionar' })).not.toBeInTheDocument();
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
