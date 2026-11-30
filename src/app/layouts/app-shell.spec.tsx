import { describe, expect, it } from 'vitest';
import { act, render, screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { List, Wallet, PieChart } from 'lucide-react';
import { http, HttpResponse } from 'msw';
import {
    Link,
    Outlet,
    RouterProvider,
    createMemoryHistory,
    createRootRoute,
    createRoute,
    createRouter,
    type AnyRoute,
    type AnyRouter
} from '@tanstack/react-router';
import { SessionProvider } from '@/app/providers/session-provider';
import { BillingContext } from '@/shared/lib/billing/billing-context';
import { billingState } from '../../../test/fixtures/billing';
import { server } from '../../../test/msw/server';
import { signedInHandlers } from '../../../test/msw/handlers/auth.handlers';
import type { NavArea } from './app-nav';
import { AppShell } from './app-shell';

const ASSETS_PATH: string = '/portfolio/assets';

const BADGE_AREAS: readonly NavArea[] = [
    {
        id: 'spending',
        to: '/portfolio',
        labelKey: 'navGroupSpending',
        icon: List,
        items: [{ id: 'transactions', to: '/portfolio', labelKey: 'navSpendingTransactions', icon: List, badge: 'spendingUncategorized' }]
    }
];

const AREAS: readonly NavArea[] = [
    {
        id: 'portfolio',
        to: '/portfolio',
        labelKey: 'navNetWorth',
        icon: PieChart,
        items: [
            { id: 'overview', to: '/portfolio', labelKey: 'navNetWorthOverview', icon: PieChart, carrySearch: ['holder'] },
            { id: 'assets', to: '/portfolio/assets', labelKey: 'navPortfolioAssets', icon: Wallet, carrySearch: ['holder'] }
        ]
    },
    { id: 'extra', to: '/extra', labelKey: 'navSpendingCuts', icon: Wallet, items: [] }
];

async function hoverArea(user: UserEvent, name: string): Promise<HTMLElement> {
    const nav: HTMLElement = await screen.findByRole('navigation', { name: 'Navegação principal' });
    await user.hover(within(nav).getByRole('link', { name }));
    return screen.getByRole('region', { name });
}

function renderShell(areas: readonly NavArea[], path: string): AnyRouter {
    server.use(...signedInHandlers());
    const root: AnyRoute = createRootRoute({ component: Outlet });
    const shell: AnyRoute = createRoute({
        getParentRoute: () => root,
        id: 'shell',
        component: () => (
            <AppShell areas={areas}>
                <Link to={ASSETS_PATH}>ir para ativos</Link>
                <Outlet />
            </AppShell>
        )
    });
    const pages: AnyRoute[] = ['portfolio', 'portfolio/assets', 'portfolio/assets/42', 'extra'].map((page: string) =>
        createRoute({ getParentRoute: () => shell, path: `/${page}`, component: () => <main>{`pagina ${page}`}</main> })
    );
    const router: AnyRouter = createRouter({
        routeTree: root.addChildren([shell.addChildren(pages)]),
        history: createMemoryHistory({ initialEntries: [path] })
    });
    render(
        <QueryClientProvider client={new QueryClient()}>
            <SessionProvider>
                <BillingContext value={billingState()}>
                    <RouterProvider router={router} />
                </BillingContext>
            </SessionProvider>
        </QueryClientProvider>
    );
    return router;
}

describe('AppShell', () => {
    it('shows only the areas in the rail and opens the sub-pages on hover', async () => {
        const user: UserEvent = userEvent.setup();
        renderShell(AREAS, '/portfolio/assets');

        const nav: HTMLElement = await screen.findByRole('navigation', { name: 'Navegação principal' });
        expect(
            within(nav)
                .getAllByRole('link')
                .map((link: HTMLElement) => link.textContent)
        ).toEqual(['Patrimônio', 'Onde cortar']);
        expect(screen.queryByRole('region', { name: 'Patrimônio' })).not.toBeInTheDocument();

        const flyout: HTMLElement = await hoverArea(user, 'Patrimônio');
        expect(within(flyout).getByRole('link', { name: 'Meus ativos' })).toHaveAttribute('aria-current', 'page');
        expect(within(flyout).getByRole('link', { name: 'Visão geral' })).not.toHaveAttribute('aria-current');
    });

    it('keeps the parent item of a nested page as the only active one', async () => {
        const user: UserEvent = userEvent.setup();
        renderShell(AREAS, '/portfolio/assets/42');

        const flyout: HTMLElement = await hoverArea(user, 'Patrimônio');
        expect(within(flyout).getByRole('link', { name: 'Meus ativos' })).toHaveAttribute('aria-current', 'page');
        expect(within(flyout).getByRole('link', { name: 'Visão geral' })).not.toHaveAttribute('aria-current');
    });

    it('closes the sub-pages when the pointer leaves and on Escape', async () => {
        const user: UserEvent = userEvent.setup();
        renderShell(AREAS, '/portfolio');

        await hoverArea(user, 'Patrimônio');
        await user.unhover(screen.getByRole('navigation', { name: 'Navegação principal' }));
        expect(screen.queryByRole('region', { name: 'Patrimônio' })).not.toBeInTheDocument();

        await hoverArea(user, 'Patrimônio');
        await user.keyboard('{Escape}');
        expect(screen.queryByRole('region', { name: 'Patrimônio' })).not.toBeInTheDocument();
    });

    it('navigates from the sub-pages and closes them', async () => {
        const user: UserEvent = userEvent.setup();
        const router: AnyRouter = renderShell(AREAS, '/portfolio');

        const flyout: HTMLElement = await hoverArea(user, 'Patrimônio');
        act(() => {
            within(flyout).getByRole('link', { name: 'Meus ativos' }).focus();
        });
        await user.keyboard('{Enter}');

        expect(router.state.location.pathname).toBe(ASSETS_PATH);
        expect(screen.queryByRole('region', { name: 'Patrimônio' })).not.toBeInTheDocument();
    });

    it('opens the sub-pages from the keyboard', async () => {
        const user: UserEvent = userEvent.setup();
        renderShell(AREAS, '/extra');
        await screen.findByRole('navigation', { name: 'Navegação principal' });

        act(() => {
            within(screen.getByRole('navigation', { name: 'Navegação principal' }))
                .getByRole('link', { name: 'Patrimônio' })
                .focus();
        });
        expect(screen.getByRole('region', { name: 'Patrimônio' })).toBeInTheDocument();
        await user.tab();
        expect(within(screen.getByRole('region', { name: 'Patrimônio' })).getByRole('link', { name: 'Visão geral' })).toHaveFocus();
    });

    it('puts Copiloto on top of the rail, linking to its page and not marked elsewhere', async () => {
        renderShell(AREAS, '/portfolio');

        const copilot: HTMLElement = await screen.findByRole('link', { name: 'Copiloto' });
        expect(copilot).toHaveAttribute('href', '/copilot');
        expect(copilot).not.toHaveAttribute('aria-current');
    });

    it('carries the holder between the sub-pages that filter by it', async () => {
        const user: UserEvent = userEvent.setup();
        renderShell(AREAS, '/portfolio?holder=all');

        const flyout: HTMLElement = await hoverArea(user, 'Patrimônio');
        expect(within(flyout).getByRole('link', { name: 'Meus ativos' })).toHaveAttribute('href', '/portfolio/assets?holder=all');
    });

    it('renders only the brand and the account menu without areas', async () => {
        renderShell([], '/portfolio');

        const nav: HTMLElement = await screen.findByRole('navigation', { name: 'Navegação principal' });

        expect(within(nav).queryAllByRole('link')).toHaveLength(0);
        expect((await screen.findAllByRole('button', { name: 'Abrir menu da conta' })).length).toBeGreaterThan(0);
    });

    it('opens the menu as a drawer, closes it with Escape and when navigating', async () => {
        const user: UserEvent = userEvent.setup();
        const router: AnyRouter = renderShell(AREAS, '/portfolio');

        await user.click(await screen.findByRole('button', { name: 'Abrir menu' }));
        const dialog: HTMLElement = screen.getByRole('dialog', { name: 'Navegação principal' });
        expect(dialog).toHaveFocus();
        expect(within(dialog).getByRole('link', { name: 'Meus ativos' })).toBeInTheDocument();

        await user.keyboard('{Escape}');
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Abrir menu' })).toHaveFocus();

        await user.click(screen.getByRole('button', { name: 'Abrir menu' }));
        await user.click(within(screen.getByRole('dialog')).getByRole('link', { name: 'Meus ativos' }));
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(router.state.location.pathname).toBe('/portfolio/assets');
    });

    it('closes the drawer from the overlay and from the close button', async () => {
        const user: UserEvent = userEvent.setup();
        renderShell(AREAS, '/portfolio');

        await user.click(await screen.findByRole('button', { name: 'Abrir menu' }));
        await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Fechar menu' }));
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Abrir menu' }));
        const overlay: HTMLElement | undefined = screen
            .getAllByRole('button', { name: 'Fechar menu' })
            .find((node: HTMLElement) => node.tabIndex === -1);
        await user.click(overlay as HTMLElement);
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('keeps the focus inside the drawer', async () => {
        const user: UserEvent = userEvent.setup();
        renderShell(AREAS, '/portfolio');
        await user.click(await screen.findByRole('button', { name: 'Abrir menu' }));
        const dialog: HTMLElement = screen.getByRole('dialog');
        const focusables: HTMLElement[] = Array.from(dialog.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')).filter(
            (node: HTMLElement) => node.tabIndex !== -1
        );

        act(() => {
            focusables[focusables.length - 1]?.focus();
        });
        await user.tab();
        expect(focusables[0]).toHaveFocus();

        await user.tab({ shift: true });
        expect(focusables[focusables.length - 1]).toHaveFocus();
    });

    it('shows the uncategorized count in the menu and in the top bar button', async () => {
        const user: UserEvent = userEvent.setup();
        server.use(http.get('*/spending/transactions/uncategorized-count', () => HttpResponse.json({ count: 3 })));
        renderShell(BADGE_AREAS, '/portfolio');

        await screen.findByRole('button', { name: 'Abrir menu, 3 transações sem categoria' });
        const flyout: HTMLElement = await hoverArea(user, 'Gastos');
        expect(within(flyout).getByRole('link', { name: /3 transações sem categoria/ })).toBeInTheDocument();
        await user.keyboard('{Escape}');

        await user.click(await screen.findByRole('button', { name: 'Abrir menu, 3 transações sem categoria' }));
        expect(within(screen.getByRole('dialog')).getByRole('link', { name: /3 transações sem categoria/ })).toBeInTheDocument();
    });

    it('uses the singular when there is one uncategorized transaction', async () => {
        server.use(http.get('*/spending/transactions/uncategorized-count', () => HttpResponse.json({ count: 1 })));
        renderShell(BADGE_AREAS, '/portfolio');

        expect(await screen.findByRole('button', { name: 'Abrir menu, 1 transação sem categoria' })).toBeInTheDocument();
    });

    it('does not ask for the count when no item carries a badge', async () => {
        const calls: string[] = [];
        server.use(
            http.get('*/spending/transactions/uncategorized-count', () => {
                calls.push('count');
                return HttpResponse.json({ count: 3 });
            })
        );
        renderShell(AREAS, '/portfolio');

        await screen.findByRole('navigation', { name: 'Navegação principal' });

        expect(calls).toEqual([]);
        expect(screen.getByRole('button', { name: 'Abrir menu' })).toBeInTheDocument();
    });
});
