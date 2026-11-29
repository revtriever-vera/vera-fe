import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { AnyRouter } from '@tanstack/react-router';
import { http, HttpResponse } from 'msw';
import type { SessionUser } from '@/app/providers/session-context';
import type { AccountModules } from '@/app/providers/use-modules';
import type { Sustain } from '../types';
import { sessionIdentity } from '../../../../test/fixtures/auth';
import { canonicalSummary } from '../../../../test/fixtures/spending';
import {
    onlyPortfolioSustain,
    onlySpendingSustain,
    readySustain,
    sustainIncome,
    unsupportedSustain
} from '../../../../test/fixtures/sustain';
import { installOverviewApi } from '../../../../test/helpers/overview-api';
import { server } from '../../../../test/msw/server';
import { renderRouterAt } from '../../../../test/router';

const TITLE: string = 'Seu dinheiro te sustenta?';
const OVERVIEW_TOTAL: string = 'R$ 1.773.100,40';
const SPENDING_OFF: AccountModules = { portfolio: true, spending: false };
const PORTFOLIO_OFF: AccountModules = { portfolio: false, spending: true };

function serveSession(modules: AccountModules, role: SessionUser['role'] = 'owner'): void {
    server.use(http.get('*/auth/me', (): Response => HttpResponse.json(sessionIdentity({ modules, role }))));
}

function serveSustain(sustain: Sustain): void {
    server.use(http.get('*/sustain', (): Response => HttpResponse.json(sustain)));
}

function openOverview(sustain: Sustain, role: SessionUser['role'] = 'owner'): AnyRouter {
    installOverviewApi();
    const router: AnyRouter = renderRouterAt('/portfolio', { signedIn: true });
    serveSession(SPENDING_OFF, role);
    serveSustain(sustain);
    return router;
}

function openSpending(sustain: Sustain, role: SessionUser['role'] = 'owner'): AnyRouter {
    server.use(http.get('*/spending/summary', (): Response => HttpResponse.json(canonicalSummary())));
    const router: AnyRouter = renderRouterAt('/spending', { signedIn: true });
    serveSession(PORTFOLIO_OFF, role);
    serveSustain(sustain);
    return router;
}

describe('cartão do sustento: só Investimentos', () => {
    it('mostra a renda, os proventos sem mercado e o convite para ligar os Gastos, sem porcentagem', async () => {
        openOverview(onlyPortfolioSustain());

        const region: HTMLElement = await screen.findByRole('region', { name: TITLE });
        expect(within(region).getByText('Seus investimentos sustentam R$ 1.240 por mês.')).toBeInTheDocument();
        expect(within(region).getByText('Nos últimos 12 meses caíram R$ 5.280 em proventos.')).toBeInTheDocument();
        expect(within(region).getByText('Ligue os Gastos para ver quanto disso paga da sua vida.')).toBeInTheDocument();
        expect(within(region).getByRole('button', { name: 'Ligar Gastos' })).toBeInTheDocument();
        expect(within(region).queryByText(/%/)).not.toBeInTheDocument();
    });

    it('sem história de proventos leva ao envio da Movimentação', async () => {
        openOverview({
            ...onlyPortfolioSustain(),
            income: sustainIncome({ state: 'no_history', months: 0, fromMonth: null, toMonth: null, totalMinor: null })
        });

        const region: HTMLElement = await screen.findByRole('region', { name: TITLE });
        expect(within(region).getByRole('link', { name: 'Mande a Movimentação da B3 para ver seus proventos' })).toBeInTheDocument();
    });

    it('ligar os Gastos mostra o grupo no menu, leva ao envio do extrato e refaz a conta sem recarregar', async () => {
        const user: UserEvent = userEvent.setup();
        const router: AnyRouter = openOverview(onlyPortfolioSustain());
        const region: HTMLElement = await screen.findByRole('region', { name: TITLE });
        serveSustain(readySustain());

        await user.click(within(region).getByRole('button', { name: 'Ligar Gastos' }));

        await waitFor(() => {
            expect(router.state.location.href).toBe('/settings/banks?import=true');
        });
        expect(screen.getAllByRole('link', { name: /Resumo do mês/ }).length).toBeGreaterThan(0);
        expect(await screen.findByText('Seus investimentos já sustentam 17% dos seus gastos.')).toBeInTheDocument();
    });

    it('quem só lê vê o convite sem o botão', async () => {
        openOverview(onlyPortfolioSustain(), 'viewer');

        const region: HTMLElement = await screen.findByRole('region', { name: TITLE });
        expect(within(region).getByText('Peça a quem cuida da conta para ligar.')).toBeInTheDocument();
        expect(within(region).queryByRole('button', { name: 'Ligar Gastos' })).not.toBeInTheDocument();
    });

    it('com a carteira vazia não aparece', async () => {
        openOverview({ ...onlyPortfolioSustain(), sustainable: null });

        expect(await screen.findByText(OVERVIEW_TOTAL)).toBeInTheDocument();
        expect(screen.queryByRole('region', { name: TITLE })).not.toBeInTheDocument();
    });
});

describe('cartão do sustento: só Gastos', () => {
    it('mostra o alvo e o convite para ligar os Investimentos', async () => {
        openSpending(onlySpendingSustain());

        const region: HTMLElement = await screen.findByRole('region', { name: TITLE });
        expect(
            within(region).getByText('Para seus investimentos pagarem seus gastos de R$ 6.900 por mês, o alvo é R$ 2.070.000.')
        ).toBeInTheDocument();
        expect(within(region).getByText('Ligue os Investimentos para ver quanto você já tem disso.')).toBeInTheDocument();
        expect(within(region).queryByRole('button', { name: 'Ver a conta' })).not.toBeInTheDocument();
    });

    it('ligar os Investimentos leva ao cadastro da carteira', async () => {
        const user: UserEvent = userEvent.setup();
        const router: AnyRouter = openSpending(onlySpendingSustain());
        const region: HTMLElement = await screen.findByRole('region', { name: TITLE });

        await user.click(within(region).getByRole('button', { name: 'Ligar Investimentos' }));

        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/portfolio/get-started');
        });
    });

    it('sem mês fechado diz o que falta, sem valor de alvo', async () => {
        openSpending(
            onlySpendingSustain({
                spending: { averageMinor: null, fixedAverageMinor: null, months: [], hasSample: false, availableOn: '2026-12-01' },
                target: null
            })
        );

        const region: HTMLElement = await screen.findByRole('region', { name: TITLE });
        expect(within(region).getByText(/Falta fechar o primeiro mês de gastos: em 1º de dezembro/)).toBeInTheDocument();
        expect(within(region).queryByText(/R\$/)).not.toBeInTheDocument();
        expect(within(region).getByRole('button', { name: 'Ligar Investimentos' })).toBeInTheDocument();
    });

    it('quem só lê vê o convite sem o botão', async () => {
        openSpending(onlySpendingSustain(), 'viewer');

        const region: HTMLElement = await screen.findByRole('region', { name: TITLE });
        expect(within(region).getByText('Peça a quem cuida da conta para ligar.')).toBeInTheDocument();
        expect(within(region).queryByRole('button', { name: 'Ligar Investimentos' })).not.toBeInTheDocument();
    });
});

describe('cartão do sustento: um módulo, onde não aparece', () => {
    it('com moeda fora de reais não aparece com um módulo desligado', async () => {
        openOverview(unsupportedSustain());

        expect(await screen.findByText(OVERVIEW_TOTAL)).toBeInTheDocument();
        expect(screen.queryByRole('region', { name: TITLE })).not.toBeInTheDocument();
    });

    it('só Gastos não aparece na Visão geral', async () => {
        openOverview(onlySpendingSustain());

        expect(await screen.findByText(OVERVIEW_TOTAL)).toBeInTheDocument();
        expect(screen.queryByRole('region', { name: TITLE })).not.toBeInTheDocument();
    });
});
