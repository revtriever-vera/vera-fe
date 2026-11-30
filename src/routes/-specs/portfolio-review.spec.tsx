import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { screen, waitFor } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { AnyRouter } from '@tanstack/react-router';
import { problem } from '../../../test/fixtures/auth';
import { sampleReview, sampleReviewList } from '../../../test/fixtures/monthly-review';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

function countLists(): { lists: number } {
    const counter: { lists: number } = { lists: 0 };
    server.use(
        http.get('*/portfolio-watch/monthly-reviews', (): Response => {
            counter.lists += 1;
            return HttpResponse.json(sampleReviewList());
        }),
        http.get('*/portfolio-watch/monthly-reviews/:month', (): Response => HttpResponse.json(sampleReview()))
    );
    return counter;
}

async function landsOn(router: AnyRouter, pathname: string): Promise<void> {
    await waitFor(() => {
        expect(router.state.location.pathname).toBe(pathname);
    });
}

describe('rota /portfolio/review leva ao post', () => {
    it('com ?month= vai direto para a página do mês, sem ler a lista', async () => {
        const counter: { lists: number } = countLists();
        const router: AnyRouter = renderRouterAt('/portfolio/review?month=2026-09', { signedIn: true });

        await landsOn(router, '/learn/review/2026-09');
        expect(counter.lists).toBe(0);
    });

    it('sem mês vai para o Raio-X mais recente', async () => {
        countLists();
        const router: AnyRouter = renderRouterAt('/portfolio/review', { signedIn: true });

        await landsOn(router, '/learn/review/2026-10');
        expect(await screen.findByRole('heading', { level: 1, name: 'Seu outubro em números' })).toBeInTheDocument();
    });

    it('sem nenhum Raio-X vai para Aprender', async () => {
        const router: AnyRouter = renderRouterAt('/portfolio/review', { signedIn: true });

        await landsOn(router, '/learn');
    });

    it('com a lista falhando mostra o erro e, ao tentar de novo, segue para o mês', async () => {
        server.use(
            http.get('*/portfolio-watch/monthly-reviews', () => HttpResponse.json(problem('core.internal_error', 500), { status: 500 }))
        );
        const user: UserEvent = userEvent.setup();
        const router: AnyRouter = renderRouterAt('/portfolio/review', { signedIn: true });

        expect(await screen.findByText('Não foi possível carregar o Raio-X do mês.', undefined, { timeout: 8000 })).toBeInTheDocument();
        countLists();
        await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));
        await landsOn(router, '/learn/review/2026-10');
    });
});
