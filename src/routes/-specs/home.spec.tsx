import { describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import type { AnyRouter } from '@tanstack/react-router';
import { http, HttpResponse } from 'msw';
import type { SessionIdentity } from '@/features/auth/types';
import { sessionIdentity } from '../../../test/fixtures/auth';
import { signedInHandlers } from '../../../test/msw/handlers/auth.handlers';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

function renderHomeWith(modules: SessionIdentity['modules']): AnyRouter {
    server.use(...signedInHandlers());
    server.use(http.get('*/auth/me', (): Response => HttpResponse.json({ ...sessionIdentity(), modules })));
    return renderRouterAt('/');
}

describe('/: início de quem entrou', () => {
    it('com a carteira ligada, abre a visão geral do Patrimônio em vez de uma tela vazia', async () => {
        const router: AnyRouter = renderHomeWith({ portfolio: true, spending: false });

        expect(await screen.findByRole('heading', { name: 'Visão geral', level: 1 })).toBeInTheDocument();
        expect(router.state.location.pathname).toBe('/net-worth');
    });

    it('com os dois módulos ligados, abre a visão geral do Patrimônio', async () => {
        const router: AnyRouter = renderHomeWith({ portfolio: true, spending: true });

        expect(await screen.findByRole('heading', { name: 'Visão geral', level: 1 })).toBeInTheDocument();
        expect(router.state.location.pathname).toBe('/net-worth');
    });

    it('só com gastos ligados, abre Gastos', async () => {
        const router: AnyRouter = renderHomeWith({ portfolio: false, spending: true });

        expect(await screen.findByRole('heading', { name: 'Gastos', level: 1 })).toBeInTheDocument();
        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/spending');
        });
    });
});
