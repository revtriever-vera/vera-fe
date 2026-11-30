import { describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { AnyRouter } from '@tanstack/react-router';
import { currentNavPages, goToNavPage } from '../../../test/helpers/app-nav';
import { installClassDetailApi } from '../../../test/helpers/class-detail-api';
import { installContributionApi } from '../../../test/helpers/contribution-api';
import { renderRouterAt } from '../../../test/router';

describe('rotas de /portfolio', () => {
    it.each([
        ['/portfolio', 'Visão geral', 'Patrimônio'],
        ['/portfolio/targets', 'Aportar', 'Aportar'],
        ['/portfolio/contribution', 'Aportar', 'Aportar'],
        ['/portfolio/classes/class-acoes-br', 'Aportar', 'Ações Brasil'],
        ['/portfolio/goals', 'Objetivos', 'Objetivos'],
        ['/portfolio/assets', 'Meus ativos', 'Meus ativos']
    ])('em %s só a subpágina %s fica marcada no menu Patrimônio', async (path: string, active: string, title: string) => {
        const user: UserEvent = userEvent.setup();
        installClassDetailApi();
        renderRouterAt(path, { signedIn: true });

        expect(await screen.findByRole('heading', { name: title, level: 1 })).toBeInTheDocument();
        expect(screen.queryByRole('navigation', { name: 'Seções da carteira' })).not.toBeInTheDocument();
        expect(await currentNavPages(user, 'Patrimônio')).toEqual([active]);
    });

    it('o menu lateral navega entre as telas', async () => {
        const user: UserEvent = userEvent.setup();
        const router: AnyRouter = renderRouterAt('/portfolio', { signedIn: true });
        await screen.findByRole('heading', { name: 'Patrimônio', level: 1 });

        await goToNavPage(user, 'Patrimônio', 'Meus ativos');

        await screen.findByRole('heading', { name: 'Meus ativos', level: 1 });
        expect(router.state.location.pathname).toBe('/portfolio/assets');
    });

    it('valida o parâmetro de busca de /portfolio/assets', async () => {
        const router: AnyRouter = renderRouterAt('/portfolio/assets?add=true&classId=x', { signedIn: true });
        await screen.findByRole('heading', { name: 'Meus ativos', level: 1 });

        expect(router.state.location.search).toEqual({ add: true, classId: 'x' });
    });

    it('descarta um parâmetro inválido em /portfolio/assets sem lançar', async () => {
        const router: AnyRouter = renderRouterAt('/portfolio/assets?add=talvez', { signedIn: true });
        await screen.findByRole('heading', { name: 'Meus ativos', level: 1 });

        expect(router.state.location.search).toEqual({});
    });

    it('lê o valor do aporte como número', async () => {
        installContributionApi();
        const router: AnyRouter = renderRouterAt('/portfolio/contribution?amount=1500', { signedIn: true });
        await screen.findByRole('heading', { name: 'Aportar', level: 1 });

        expect(router.state.location.search).toEqual({ amount: 1500 });
    });

    it('degrada /portfolio/contribution?amount=abc sem lançar', async () => {
        installContributionApi();
        const router: AnyRouter = renderRouterAt('/portfolio/contribution?amount=abc', { signedIn: true });
        await screen.findByRole('heading', { name: 'Aportar', level: 1 });

        await waitFor(() => {
            expect(router.state.location.search).toEqual({ amount: 10000 });
        });
    });
});
