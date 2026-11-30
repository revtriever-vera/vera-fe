import { describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AnyRouter } from '@tanstack/react-router';
import { installOverviewApi } from '../../../test/helpers/overview-api';
import { renderRouterAt } from '../../../test/router';
import { currentNavPages } from '../../../test/helpers/app-nav';

describe('/portfolio: a visão geral virou o Patrimônio', () => {
    it('abre o Patrimônio, com a carteira × meta e a Visão geral marcada no menu', async () => {
        installOverviewApi();
        const router: AnyRouter = renderRouterAt('/portfolio', { signedIn: true });

        expect(await screen.findByRole('region', { name: 'Sua carteira × meta' })).toBeInTheDocument();
        expect(router.state.location.pathname).toBe('/net-worth');
        expect(screen.getByRole('heading', { name: 'Visão geral', level: 1 })).toBeInTheDocument();
        expect(await currentNavPages(userEvent.setup(), 'Patrimônio')).toEqual(['Visão geral']);
    });

    it('leva o filtro de titular junto', async () => {
        installOverviewApi();
        const router: AnyRouter = renderRouterAt('/portfolio?holder=all', { signedIn: true });

        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/net-worth');
        });
        expect(router.state.location.search).toEqual({ holder: 'all' });
    });
});
