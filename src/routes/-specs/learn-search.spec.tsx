import { afterEach, describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { AnyRouter } from '@tanstack/react-router';
import { sessionIdentity } from '../../../test/fixtures/auth';
import { feedDocument, feedStudy, learnFeedPage } from '../../../test/fixtures/study';
import { signedInHandlers } from '../../../test/msw/handlers/auth.handlers';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

function recordFeed(found: boolean = true): URLSearchParams[] {
    const requests: URLSearchParams[] = [];
    server.use(
        http.get('*/learn/feed', ({ request }: { request: Request }): Response => {
            const params: URLSearchParams = new URL(request.url).searchParams;
            requests.push(params);
            return HttpResponse.json(learnFeedPage(found ? [feedDocument(), feedStudy()] : []));
        })
    );
    return requests;
}

function lastRequest(requests: readonly URLSearchParams[]): Record<string, string> {
    return Object.fromEntries(requests.at(-1)?.entries() ?? []);
}

async function searchBox(): Promise<HTMLElement> {
    return screen.findByRole('searchbox', { name: 'Buscar no feed' });
}

afterEach(() => {
    server.events.removeAllListeners();
});

describe('rota /learn: busca e filtros na URL', () => {
    it('ao recarregar com ?q=petr&filter=assets mantém a busca e o filtro', async () => {
        const requests: URLSearchParams[] = recordFeed();
        renderRouterAt('/learn?q=petr&filter=assets', { signedIn: true });

        expect(await searchBox()).toHaveValue('petr');
        expect(screen.getByRole('button', { name: 'Seus ativos' })).toHaveAttribute('aria-pressed', 'true');
        await waitFor(() => {
            expect(lastRequest(requests)).toMatchObject({ q: 'petr', filter: 'assets' });
        });
    });

    it('um filtro inválido cai para Tudo', async () => {
        const requests: URLSearchParams[] = recordFeed();
        renderRouterAt('/learn?filter=lixo', { signedIn: true });

        await screen.findByRole('feed');
        expect(screen.getByRole('button', { name: 'Seus ativos' })).toHaveAttribute('aria-pressed', 'false');
        expect(screen.getByRole('button', { name: 'Estudo' })).toHaveAttribute('aria-pressed', 'false');
        expect(lastRequest(requests).filter).toBeUndefined();
    });

    it('clicar no filtro ativo volta para Tudo e a URL acompanha', async () => {
        recordFeed();
        const user: UserEvent = userEvent.setup();
        const router: AnyRouter = renderRouterAt('/learn', { signedIn: true });
        const study: HTMLElement = await screen.findByRole('button', { name: 'Estudo' });

        await user.click(study);
        await waitFor(() => {
            expect(router.state.location.search).toMatchObject({ filter: 'study' });
        });
        await user.click(study);
        await waitFor(() => {
            expect(router.state.location.search).not.toHaveProperty('filter', 'study');
        });
    });
});

describe('rota /learn: digitar a busca', () => {
    it('busca depois de uma pausa, com 2 letras ou mais, e o foco fica no campo', async () => {
        const requests: URLSearchParams[] = recordFeed();
        const user: UserEvent = userEvent.setup();
        const router: AnyRouter = renderRouterAt('/learn', { signedIn: true });
        const box: HTMLElement = await searchBox();

        await user.type(box, 'p');
        await user.type(box, 'etr');
        await waitFor(() => {
            expect(router.state.location.search).toMatchObject({ q: 'petr' });
        });
        await waitFor(() => {
            expect(lastRequest(requests).q).toBe('petr');
        });
        expect(box).toHaveFocus();
        expect(requests.some((params: URLSearchParams): boolean => params.get('q') === 'p')).toBe(false);
    });

    it('sem resultado diz "Nada encontrado" e limpar volta ao feed com o foco no campo', async () => {
        recordFeed(false);
        const user: UserEvent = userEvent.setup();
        renderRouterAt('/learn?q=xyzxyz', { signedIn: true });

        expect(await screen.findByRole('heading', { name: 'Nada encontrado para “xyzxyz”' })).toBeInTheDocument();
        recordFeed();
        const buttons: HTMLElement[] = screen.getAllByRole('button', { name: 'Limpar busca' });
        await user.click(buttons.at(-1) as HTMLElement);

        expect(await screen.findByRole('feed')).toBeInTheDocument();
        expect(await searchBox()).toHaveValue('');
        expect(await searchBox()).toHaveFocus();
    });
});

describe('rota /learn: titular', () => {
    it('com mais de uma pessoa mostra o filtro de titular e o feed segue o titular', async () => {
        const requests: URLSearchParams[] = recordFeed();
        const user: UserEvent = userEvent.setup();
        renderRouterAt('/learn', { signedIn: true });

        const filter: HTMLElement = await screen.findByRole('radiogroup', { name: 'Filtrar por titular' });
        await user.click(within(filter).getByRole('radio', { name: 'Conta toda' }));

        await waitFor(() => {
            expect(lastRequest(requests).holder).toBe('all');
        });
    });

    it('com Investimentos desligado não mostra o filtro de titular', async () => {
        recordFeed();
        server.use(
            http.get('*/auth/me', () => HttpResponse.json(sessionIdentity({ modules: { portfolio: false, spending: true } }))),
            ...signedInHandlers()
        );
        renderRouterAt('/learn');

        await screen.findByRole('feed');
        expect(screen.queryByRole('radiogroup', { name: 'Filtrar por titular' })).not.toBeInTheDocument();
    });
});
