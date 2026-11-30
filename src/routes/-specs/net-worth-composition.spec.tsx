import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { sessionIdentity } from '../../../test/fixtures/auth';
import { member, membersList } from '../../../test/fixtures/members';
import { apartment, mortgage, netWorthItem, overviewWith } from '../../../test/fixtures/net-worth';
import { emptyOverview } from '../../../test/fixtures/portfolio';
import { installOverviewApi } from '../../../test/helpers/overview-api';
import { signedInHandlers } from '../../../test/msw/handlers/auth.handlers';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

const PORTFOLIO_TOTAL: number = 177310040;

function plain(element: HTMLElement): string {
    return (element.textContent ?? '').replace(/\u00a0/g, ' ');
}

function open(portfolio: boolean = true): void {
    server.use(
        http.get('*/members', (): Response => HttpResponse.json(membersList({ members: [member()], invites: [] }))),
        http.get('*/auth/me', (): Response => HttpResponse.json(sessionIdentity({ modules: { portfolio, spending: true } }))),
        ...signedInHandlers()
    );
    renderRouterAt('/net-worth');
}

function serve(items: Parameters<typeof overviewWith>[0], investments: number = PORTFOLIO_TOTAL): void {
    server.use(http.get('*/net-worth', (): Response => HttpResponse.json(overviewWith(items, investments))));
}

async function card(): Promise<HTMLElement> {
    const region: HTMLElement = await screen.findByRole('region', { name: 'Quanto você tem' });
    await within(region).findByRole('list', { name: 'Composição do que você tem' });
    return region;
}

function legend(region: HTMLElement): HTMLElement {
    return within(region).getByRole('list', { name: 'Composição do que você tem' });
}

describe('quanto você tem: a pizza', () => {
    it('soma investimentos por classe e bens por tipo, com a fatia de cada um na legenda', async () => {
        installOverviewApi();
        serve([netWorthItem(), apartment(), mortgage()]);
        open();
        const region: HTMLElement = await card();

        expect(plain(region)).toContain('Você temR$ 2.198.100,40');
        expect(plain(legend(region))).toContain('Investimentos80,7%');
        expect(plain(legend(region))).toContain('Bens19,3%');
        expect(within(legend(region)).getByRole('button', { name: /^Imóvel\s?18,2%/ })).toBeInTheDocument();
        expect(within(legend(region)).getByRole('button', { name: /^Cripto\s?9,4%/ })).toBeInTheDocument();
    });

    it('as dívidas ficam fora da pizza, numa linha só', async () => {
        installOverviewApi();
        serve([apartment(), mortgage()]);
        open();
        const region: HTMLElement = await card();

        expect(plain(region)).toContain('Com R$ 250.000,00 em dívidas, seu patrimônio líquido é');
        expect(within(legend(region)).queryByRole('button', { name: /Financiamento/ })).not.toBeInTheDocument();
    });

    it('o foco num bem mostra valor, fatia, quantos itens e a data do último valor', async () => {
        installOverviewApi();
        serve([apartment(), apartment({ id: 'casa-2', name: 'Casa', valueMinor: 10000000, valueDate: '2026-11-15' })]);
        open();
        const region: HTMLElement = await card();
        const user: UserEvent = userEvent.setup();

        within(legend(region))
            .getByRole('button', { name: /^Imóvel/ })
            .focus();
        await user.keyboard('{Shift}');

        const tip: HTMLElement = await screen.findByRole('tooltip');
        expect(plain(tip)).toContain('R$ 500.000,00');
        expect(plain(tip)).toContain('2 itens');
        expect(plain(tip)).toContain('Último valor informado em 15/11/2026');
    });

    it('a tabela para leitor de tela traz cada fatia com valor e fatia do total', async () => {
        installOverviewApi();
        serve([netWorthItem()]);
        open();
        const region: HTMLElement = await card();
        const table: HTMLElement = within(region).getByRole('table', {
            name: 'Quanto você tem, por classe de investimento e por tipo de bem'
        });

        expect(plain(within(table).getByRole('row', { name: /^FGTS/ }))).toBe('FGTSR$ 25.000,001,4%');
    });

    it('sem o módulo Investimentos, a pizza só tem bens', async () => {
        serve([apartment()], 0);
        server.use(
            http.get('*/net-worth', (): Response =>
                HttpResponse.json({ ...overviewWith([apartment()], 0), investments: { included: false, valueMinor: 0, missingQuotes: 0 } })
            )
        );
        open(false);
        const region: HTMLElement = await card();

        expect(plain(legend(region))).toContain('Bens100%');
        expect(within(region).queryByText('Investimentos')).not.toBeInTheDocument();
        expect(screen.queryByRole('region', { name: 'Sua carteira × meta' })).not.toBeInTheDocument();
    });

    it('com bens e carteira vazia, pede para adicionar investimentos', async () => {
        installOverviewApi({ overview: emptyOverview() });
        serve([apartment()], 0);
        open();
        const region: HTMLElement = await card();

        expect(within(region).getByRole('link', { name: 'Adicionar investimentos' })).toHaveAttribute('href', '/portfolio/get-started');
    });

    it('sem nada, mostra o caminho para cadastrar o primeiro ativo', async () => {
        installOverviewApi({ overview: emptyOverview() });
        serve([], 0);
        open();

        expect(await screen.findByRole('heading', { name: 'Nenhum ativo cadastrado' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Cadastrar meu primeiro ativo' })).toHaveAttribute('href', '/portfolio/get-started');
    });
});
