import { afterEach, describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { NoticeFeed, NoticeFeedItem } from '@/features/notices/types';
import { tokenStore } from '@/shared/lib/api/token-store';
import { problem } from '../../../test/fixtures/auth';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

afterEach((): void => {
    tokenStore.set(null);
});

function notice(id: string, text: string, path: string, createdAt: string, seen: boolean = false): NoticeFeedItem {
    return { id, type: 'recurring_due', text, path, createdAt, sent: true, seen };
}

const NETFLIX: NoticeFeedItem = notice('n1', 'Amanhã vence Netflix: R$ 55,90.', '/spending/recurring', '2026-11-28T12:00:00.000Z');
const GOAL: NoticeFeedItem = notice('n2', 'Objetivo atrasado: Reserva.', '/goals', '2026-11-26T12:00:00.000Z');
const OLD: NoticeFeedItem = notice('n3', 'Hoje cai o provento de ITUB4.', '/portfolio/agenda', '2026-11-10T12:00:00.000Z', true);

interface FeedCalls {
    feedCalls: number;
    seenCalls: number;
}

function serveFeed(feed: NoticeFeed): FeedCalls {
    const calls: FeedCalls = { feedCalls: 0, seenCalls: 0 };
    let current: NoticeFeed = feed;
    server.use(
        http.get('*/notifications/feed', () => {
            calls.feedCalls += 1;
            return HttpResponse.json(current);
        }),
        http.post('*/notifications/feed/seen', () => {
            calls.seenCalls += 1;
            current = { items: current.items.map((item: NoticeFeedItem) => ({ ...item, seen: true })), unseen: 0 };
            return HttpResponse.json({ seen: feed.unseen });
        })
    );
    return calls;
}

async function openApp(): Promise<void> {
    renderRouterAt('/portfolio', { signedIn: true });
    await screen.findByRole('navigation', { name: 'Navegação principal' });
}

describe('Avisos no topo do app', () => {
    it('mostra o aviso mais recente com o link da tela dele, sem Ver todos quando há um só', async () => {
        serveFeed({ items: [NETFLIX, OLD], unseen: 1 });
        await openApp();

        const strip: HTMLElement = await screen.findByRole('region', { name: 'Avisos da Vera' });
        expect(within(strip).getByRole('link', { name: 'Amanhã vence Netflix: R$ 55,90.' })).toHaveAttribute('href', '/spending/recurring');
        expect(within(strip).queryByRole('button', { name: /Ver todos/ })).toBeNull();
    });

    it('com mais de um, Ver todos abre a lista dos 30 dias com a data, o link e o caminho para Configurações', async () => {
        serveFeed({ items: [NETFLIX, GOAL, OLD], unseen: 2 });
        const user: UserEvent = userEvent.setup();
        await openApp();
        const strip: HTMLElement = await screen.findByRole('region', { name: 'Avisos da Vera' });

        await user.click(within(strip).getByRole('button', { name: 'Ver todos (2)' }));

        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Avisos dos últimos 30 dias' });
        const links: HTMLElement[] = within(dialog).getAllByRole('link');
        expect(links.map((link: HTMLElement) => link.textContent)).toEqual([NETFLIX.text, GOAL.text, OLD.text, 'Configurar os avisos']);
        expect(within(dialog).getByRole('link', { name: OLD.text })).toHaveAttribute('href', '/portfolio/agenda');
        expect(within(dialog).getByRole('link', { name: 'Configurar os avisos' })).toHaveAttribute('href', '/settings/preferences');
        expect(within(dialog).getByText('28 de novembro · não visto')).toBeInTheDocument();
        expect(within(dialog).getByText('10 de novembro')).toBeInTheDocument();
    });

    it('Marcar como vistos chama a API e o destaque some sem recarregar', async () => {
        const calls: FeedCalls = serveFeed({ items: [NETFLIX, GOAL], unseen: 2 });
        const user: UserEvent = userEvent.setup();
        await openApp();
        const strip: HTMLElement = await screen.findByRole('region', { name: 'Avisos da Vera' });

        await user.click(within(strip).getByRole('button', { name: 'Marcar como vistos' }));

        await waitFor((): void => {
            expect(screen.queryByRole('region', { name: 'Avisos da Vera' })).toBeNull();
        });
        expect(calls.seenCalls).toBe(1);
        expect(await screen.findByText('Avisos marcados como vistos.')).toBeInTheDocument();
    });

    it('mostra o texto sem link quando o caminho não é interno', async () => {
        serveFeed({ items: [notice('n9', 'Aviso de fora.', 'https://example.com', '2026-11-28T12:00:00.000Z')], unseen: 1 });
        await openApp();

        const strip: HTMLElement = await screen.findByRole('region', { name: 'Avisos da Vera' });
        expect(within(strip).getByText('Aviso de fora.')).toBeInTheDocument();
        expect(within(strip).queryByRole('link')).toBeNull();
    });

    it('sem aviso novo, o topo não mostra nada', async () => {
        const calls: FeedCalls = serveFeed({ items: [OLD], unseen: 0 });
        await openApp();

        await waitFor((): void => {
            expect(calls.feedCalls).toBe(1);
        });
        expect(screen.queryByRole('region', { name: 'Avisos da Vera' })).toBeNull();
    });

    it('contra uma API sem a lista (404), o topo não mostra nada nem erro', async () => {
        const calls: FeedCalls = { feedCalls: 0, seenCalls: 0 };
        server.use(
            http.get('*/notifications/feed', () => {
                calls.feedCalls += 1;
                return HttpResponse.json(problem('core.not_found', 404), { status: 404 });
            })
        );
        await openApp();

        await waitFor((): void => {
            expect(calls.feedCalls).toBe(1);
        });
        expect(screen.queryByRole('region', { name: 'Avisos da Vera' })).toBeNull();
        expect(screen.queryByRole('alert')).toBeNull();
    });
});
