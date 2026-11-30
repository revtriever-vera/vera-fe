import { afterEach, describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { feedDocument, feedStudy, learnFeedPage, studyCatalog, studyMaterials } from '../../../../test/fixtures/study';
import { renderInRouter } from '../../../../test/helpers/render-in-router';
import { server } from '../../../../test/msw/server';
import type { LearnFeedItem, LearnFeedResponse } from '../types';
import { LearnPage } from './learn-page';

function problem(status: number, type: string = 'x'): Response {
    return HttpResponse.json({ type, title: 'x', status, detail: 'x', requestId: null }, { status });
}

function documents(count: number, from: number = 0): LearnFeedItem[] {
    return Array.from({ length: count }, (_unused: unknown, index: number): LearnFeedItem =>
        feedDocument({ id: `doc-${String(from + index)}`, title: `Documento ${String(from + index)}` })
    );
}

function servePages(pages: Readonly<Record<string, LearnFeedResponse | 'fail'>>, cursors: string[] = []): void {
    server.use(
        http.get('*/learn/feed', ({ request }: { request: Request }): Response => {
            const cursor: string = new URL(request.url).searchParams.get('cursor') ?? 'first';
            cursors.push(cursor);
            const page: LearnFeedResponse | 'fail' | undefined = pages[cursor];
            return page === undefined || page === 'fail' ? problem(500) : HttpResponse.json(page);
        })
    );
}

async function feed(): Promise<HTMLElement> {
    return screen.findByRole('feed', { name: 'Novidades e estudo' });
}

afterEach(() => {
    server.events.removeAllListeners();
});

describe('LearnPage: feed', () => {
    it('mostra os cards como artigos do feed, com a página seguinte ao carregar mais', async () => {
        const cursors: string[] = [];
        servePages({ first: learnFeedPage(documents(2), 'c2'), c2: learnFeedPage(documents(1, 2)) }, cursors);
        const user: UserEvent = userEvent.setup();
        renderInRouter(<LearnPage />, { path: '/learn' });

        expect(within(await feed()).getAllByRole('article')).toHaveLength(2);
        await user.click(screen.getByRole('button', { name: 'Carregar mais' }));

        expect(await screen.findByRole('article', { name: 'Documento 2' })).toHaveFocus();
        expect(within(await feed()).getAllByRole('article')).toHaveLength(3);
        expect(cursors).toEqual(['first', 'c2']);
        expect(screen.getByText('Você chegou ao fim')).toBeInTheDocument();
    });

    it('com a página seguinte falhando a lista fica e dá para tentar de novo', async () => {
        const pages: Record<string, LearnFeedResponse | 'fail'> = { first: learnFeedPage(documents(2), 'c2'), c2: 'fail' };
        servePages(pages);
        const user: UserEvent = userEvent.setup();
        renderInRouter(<LearnPage />, { path: '/learn' });

        await user.click(await screen.findByRole('button', { name: 'Carregar mais' }));
        expect(await screen.findByText('Não deu para carregar mais itens.')).toBeInTheDocument();
        expect(within(await feed()).getAllByRole('article')).toHaveLength(2);

        pages.c2 = learnFeedPage(documents(1, 2));
        await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));
        expect(await screen.findByRole('article', { name: 'Documento 2' })).toBeInTheDocument();
    });

    it('não repete o aviso legal e diz que os resumos são de IA', async () => {
        servePages({ first: learnFeedPage(documents(1)) });
        renderInRouter(<LearnPage />, { path: '/learn' });

        await feed();
        expect(screen.getByText(/^Os resumos dos documentos são escritos por IA/)).toBeInTheDocument();
        expect(screen.getByText(/Isto não é uma recomendação de compra ou venda\.$/)).toBeInTheDocument();
    });
});

describe('LearnPage: estados', () => {
    it('com o feed falhando mostra o erro e tenta de novo', async () => {
        const pages: Record<string, LearnFeedResponse | 'fail'> = { first: 'fail' };
        servePages(pages);
        const user: UserEvent = userEvent.setup();
        renderInRouter(<LearnPage />, { path: '/learn' });

        expect(await screen.findByText('Não foi possível carregar o feed.')).toBeInTheDocument();
        pages.first = learnFeedPage([feedStudy()]);
        await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));
        expect(await screen.findByRole('article', { name: 'O que o FGC cobre' })).toBeInTheDocument();
    });

    it('vazio em Seus ativos leva a adicionar ativos', async () => {
        servePages({ first: learnFeedPage() });
        renderInRouter(<LearnPage search={{ filter: 'assets' }} />, { path: '/learn' });

        expect(await screen.findByRole('heading', { name: 'Nenhum documento sobre os seus ativos ainda' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Adicionar ativos' })).toHaveAttribute('href', '/portfolio/assets?add=true');
    });

    it('enquanto carrega mostra o esqueleto com o texto para leitor de tela', async () => {
        server.use(http.get('*/learn/feed', async (): Promise<Response> => new Promise<Response>((): void => undefined)));
        renderInRouter(<LearnPage />, { path: '/learn' });

        expect(await screen.findByRole('status')).toHaveTextContent('Carregando o feed');
    });

    it('/learn/<id> abre o material indicado no topo e o feed abaixo', async () => {
        server.use(http.get('*/study/materials', () => HttpResponse.json(studyMaterials(studyCatalog()))));
        servePages({ first: learnFeedPage(documents(1)) });
        renderInRouter(<LearnPage materialId="b3-fgc" />, { path: '/learn/b3-fgc' });

        const focus: HTMLElement = await screen.findByRole('region', { name: 'Material indicado' });
        expect(within(focus).getByRole('heading', { name: 'O que o FGC cobre' })).toBeInTheDocument();
        expect(await feed()).toBeInTheDocument();
        await waitFor(() => {
            expect(screen.queryByRole('alert')).not.toBeInTheDocument();
        });
    });
});
