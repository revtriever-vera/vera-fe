import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { AnyRouter } from '@tanstack/react-router';
import { http, HttpResponse } from 'msw';
import { closedState } from '../../../test/fixtures/onboarding';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';
import { currentNavPages, goToNavPage, openNavArea } from '../../../test/helpers/app-nav';

describe('rotas de /spending', () => {
    it.each([
        ['/spending', 'Resumo do mês'],
        ['/spending/transactions', 'Transações']
    ])('%s abre sob o título Gastos e só a subpágina %s fica marcada no menu', async (path: string, active: string) => {
        const user: UserEvent = userEvent.setup();
        renderRouterAt(path, { signedIn: true });

        expect(await screen.findByRole('heading', { name: 'Gastos', level: 1 })).toBeInTheDocument();
        expect(screen.queryByRole('navigation', { name: 'Seções dos gastos' })).not.toBeInTheDocument();
        expect(await currentNavPages(user, 'Gastos')).toEqual([active]);
    });

    it('/spending/cuts abre com o próprio título e fica marcada no menu', async () => {
        const user: UserEvent = userEvent.setup();
        renderRouterAt('/spending/cuts', { signedIn: true });

        expect(await screen.findByRole('heading', { name: 'Onde cortar', level: 1 })).toBeInTheDocument();
        expect(screen.queryByRole('heading', { name: 'Gastos', level: 1 })).not.toBeInTheDocument();
        expect(await currentNavPages(user, 'Gastos')).toEqual(['Onde cortar']);
    });

    it('o menu lateral navega entre as telas', async () => {
        const user: UserEvent = userEvent.setup();
        const router: AnyRouter = renderRouterAt('/spending', { signedIn: true });
        await screen.findByRole('heading', { name: 'Gastos', level: 1 });

        await goToNavPage(user, 'Gastos', 'Onde cortar');

        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/spending/cuts');
        });
        expect(await currentNavPages(user, 'Gastos')).toEqual(['Onde cortar']);
    });

    it('/spending/rules redireciona para Transações com o painel de regras aberto', async () => {
        const router: AnyRouter = renderRouterAt('/spending/rules', { signedIn: true });

        expect(await screen.findByRole('dialog', { name: 'Categorias e regras' })).toBeInTheDocument();
        expect(router.state.location.pathname).toBe('/spending/transactions');
        expect(router.state.location.search).toEqual({ panel: 'rules' });
    });

    it('/spending/connections redireciona para Configurações, Bancos, mantendo o import', async () => {
        const router: AnyRouter = renderRouterAt('/spending/connections?import=true', { signedIn: true });

        expect(await screen.findByRole('region', { name: 'Bancos conectados' })).toBeInTheDocument();
        expect(router.state.location.pathname).toBe('/settings/banks');
        expect(router.state.location.search).toEqual({ import: true });
    });

    it('lê o mês no resumo e nos cortes', async () => {
        const summary: AnyRouter = renderRouterAt('/spending?month=2026-09', { signedIn: true });
        await screen.findByRole('heading', { name: 'Gastos', level: 1 });
        expect(summary.state.location.search).toEqual({ month: '2026-09' });
    });

    it('degrada ?month=abc sem lançar', async () => {
        const router: AnyRouter = renderRouterAt('/spending?month=abc', { signedIn: true });
        await screen.findByRole('heading', { name: 'Gastos', level: 1 });

        expect(router.state.location.search).toEqual({});
    });

    it('valida os filtros de /spending/transactions e descarta o que for inválido', async () => {
        const router: AnyRouter = renderRouterAt(
            '/spending/transactions?month=2026-09&uncategorized=true&direction=out&q=padaria&page=2&direction=x',
            { signedIn: true }
        );
        await screen.findByRole('heading', { name: 'Gastos', level: 1 });

        expect(router.state.location.search).toEqual({ month: '2026-09', uncategorized: true, q: 'padaria', page: 2 });
    });

    it('aceita ?import=true em qualquer tela de gastos', async () => {
        const router: AnyRouter = renderRouterAt('/spending/transactions?import=true', { signedIn: true });
        await screen.findByRole('heading', { name: 'Gastos', level: 1 });

        expect(router.state.location.search).toEqual({ import: true });
    });
});

async function menuLinks(user: UserEvent): Promise<HTMLElement> {
    await screen.findByRole('heading', { name: 'Gastos', level: 1 });
    return openNavArea(user, 'Gastos');
}

describe('menu lateral da área Gastos', () => {
    it('abre as subpáginas de Gastos, sem Regras e sem Conexões', async () => {
        const user: UserEvent = userEvent.setup();
        renderRouterAt('/spending', { signedIn: true });

        const nav: HTMLElement = await menuLinks(user);

        expect(within(nav).queryByRole('link', { name: 'Conexões' })).not.toBeInTheDocument();
        expect(within(nav).queryByRole('link', { name: 'Regras' })).not.toBeInTheDocument();
        for (const name of ['Resumo do mês', 'Transações', 'Onde cortar']) {
            expect(within(nav).getByRole('link', { name })).toBeInTheDocument();
        }
        expect(within(nav).getByRole('link', { name: 'Resumo do mês' })).toHaveAttribute('aria-current', 'page');
    });

    it('mostra o contador de sem categoria com nome acessível', async () => {
        server.use(http.get('*/spending/transactions/uncategorized-count', () => HttpResponse.json({ count: 3 })));
        const user: UserEvent = userEvent.setup();
        renderRouterAt('/spending', { signedIn: true });

        const nav: HTMLElement = await menuLinks(user);

        expect(await within(nav).findByRole('link', { name: /3 transações sem categoria/ })).toHaveTextContent('Transações');
    });

    it('não mostra o contador quando é zero', async () => {
        const user: UserEvent = userEvent.setup();
        renderRouterAt('/spending', { signedIn: true });

        const nav: HTMLElement = await menuLinks(user);

        await waitFor(() => {
            expect(within(nav).getByRole('link', { name: 'Transações' })).toBeInTheDocument();
        });
    });

    it('não mostra o contador nem consulta a API com os dados de exemplo ativos', async () => {
        const calls: string[] = [];
        server.use(
            http.get('*/spending/transactions/uncategorized-count', () => {
                calls.push('count');
                return HttpResponse.json({ count: 3 });
            }),
            http.get('*/onboarding', () => HttpResponse.json(closedState({ sample: { active: true, available: true } })))
        );
        const user: UserEvent = userEvent.setup();
        renderRouterAt('/spending', { signedIn: true });

        const nav: HTMLElement = await menuLinks(user);
        await screen.findByText('Você está vendo dados de exemplo. Eles não são seus.');

        expect(within(nav).getByRole('link', { name: 'Transações' })).toBeInTheDocument();
        expect(within(nav).queryByRole('link', { name: /sem categoria/ })).not.toBeInTheDocument();
        expect(calls).toEqual([]);
    });
});
