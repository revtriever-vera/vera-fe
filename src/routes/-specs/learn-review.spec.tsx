import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { MonthlyReview } from '@/features/portfolio/review/types';
import { problem, sessionIdentity } from '../../../test/fixtures/auth';
import { sampleReview } from '../../../test/fixtures/monthly-review';
import { signedInHandlers } from '../../../test/msw/handlers/auth.handlers';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

function serveMonth(review: MonthlyReview): string[] {
    const asked: string[] = [];
    server.use(
        http.get('*/portfolio-watch/monthly-reviews/:month', ({ params }): Response => {
            asked.push(String(params.month));
            return HttpResponse.json(review);
        })
    );
    return asked;
}

describe('rota /learn/review/$month: conteúdo', () => {
    it('mostra o Raio-X do mês pedido, sem seletor de mês e com o caminho de volta para Aprender', async () => {
        const asked: string[] = serveMonth(sampleReview());
        renderRouterAt('/learn/review/2026-10', { signedIn: true });

        expect(await screen.findByRole('heading', { level: 1, name: 'Seu outubro em números' })).toBeInTheDocument();
        expect(await screen.findByRole('img', { name: 'Sua carteira: +1,42%' })).toBeInTheDocument();
        expect(await screen.findByText('Ações Brasil')).toBeInTheDocument();
        expect(screen.getByText('XPLG11')).toBeInTheDocument();
        expect(screen.getByText('Banco Exemplo')).toBeInTheDocument();
        expect(screen.queryByRole('combobox', { name: 'Mês do Raio-X' })).not.toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Voltar para Aprender' })).toHaveAttribute('href', '/learn');
        expect(asked).toContain('2026-10');
    });
});

describe('rota /learn/review/$month: estados', () => {
    it('mês sem Raio-X mostra o vazio', async () => {
        server.use(
            http.get('*/portfolio-watch/monthly-reviews/:month', (): Response =>
                HttpResponse.json(problem('portfolio_watch.review_not_found', 404), { status: 404 })
            )
        );
        renderRouterAt('/learn/review/2026-05', { signedIn: true });

        expect(await screen.findByText('Não há Raio-X para este mês.')).toBeInTheDocument();
    });

    it('mês inválido mostra o vazio sem chamar a API', async () => {
        const asked: string[] = serveMonth(sampleReview());
        renderRouterAt('/learn/review/lixo', { signedIn: true });

        expect(await screen.findByRole('heading', { name: 'Raio-X não encontrado' })).toBeInTheDocument();
        expect(asked).toEqual([]);
    });

    it('com erro mostra a falha e tenta de novo', async () => {
        server.use(
            http.get('*/portfolio-watch/monthly-reviews/:month', (): Response => HttpResponse.json(problem('x', 500), { status: 500 }))
        );
        const user: UserEvent = userEvent.setup();
        renderRouterAt('/learn/review/2026-10', { signedIn: true });

        expect(await screen.findByText('Não foi possível carregar o Raio-X do mês.')).toBeInTheDocument();
        serveMonth(sampleReview());
        await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));
        expect(await screen.findByRole('img', { name: 'Sua carteira: +1,42%' })).toBeInTheDocument();
    });

    it('com Investimentos desligado mostra o aviso do módulo', async () => {
        server.use(
            http.get('*/auth/me', () => HttpResponse.json(sessionIdentity({ modules: { portfolio: false, spending: true } }))),
            ...signedInHandlers()
        );
        renderRouterAt('/learn/review/2026-10');

        expect(await screen.findByRole('heading', { level: 1, name: 'Investimentos' })).toBeInTheDocument();
    });
});
