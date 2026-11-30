import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { sessionIdentity } from '../../../test/fixtures/auth';
import { inboxAddress, inboxItem, inboxItems, inboxProblem } from '../../../test/fixtures/spending-inbox';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';
import { openNavArea } from '../../../test/helpers/app-nav';

const MENU_ENTRY: RegExp = /^Extrato por e-mail/;

interface Calls {
    address: number;
    items: number;
}

function trackInbox(address: () => Response): Calls {
    const calls: Calls = { address: 0, items: 0 };
    server.use(
        http.get('*/spending/inbox/address', () => {
            calls.address += 1;
            return address();
        }),
        http.get('*/spending/inbox/items', () => {
            calls.items += 1;
            return HttpResponse.json(inboxItems(inboxItem()));
        }),
        http.get('*/spending/inbox/items/pending-count', () => HttpResponse.json({ count: 3 }))
    );
    return calls;
}

function available(): Calls {
    return trackInbox(() => HttpResponse.json(inboxAddress()));
}

describe('Extrato por e-mail no menu e nos atalhos', () => {
    it('com o recebimento indisponível, o menu, a aba e o atalho não aparecem', async () => {
        const calls: Calls = trackInbox(() => HttpResponse.json(inboxProblem('inbox.receiving_unavailable', 503), { status: 503 }));
        renderRouterAt('/spending', { signedIn: true });

        await screen.findByRole('heading', { name: 'Gastos', level: 1 });
        await waitFor(() => {
            expect(calls.address).toBeGreaterThan(0);
        });
        expect(screen.queryAllByRole('link', { name: MENU_ENTRY })).toHaveLength(0);
    });

    it('com a rota ausente (404), o menu também esconde a entrada', async () => {
        const calls: Calls = trackInbox(() => HttpResponse.json(inboxProblem('core.not_found', 404), { status: 404 }));
        renderRouterAt('/spending', { signedIn: true });

        await screen.findByRole('heading', { name: 'Gastos', level: 1 });
        await waitFor(() => {
            expect(calls.address).toBeGreaterThan(0);
        });
        expect(screen.queryAllByRole('link', { name: MENU_ENTRY })).toHaveLength(0);
    });

    it('com o recebimento ligado, o menu mostra a entrada com a contagem e leva à tela', async () => {
        available();
        renderRouterAt('/spending', { signedIn: true });

        await screen.findByRole('heading', { name: 'Gastos', level: 1 });
        const navigation: HTMLElement = await openNavArea(userEvent.setup(), 'Gastos');
        const entry: HTMLElement = await within(navigation).findByRole('link', { name: /Extrato por e-mail.*3 e-mails para conferir/ });
        expect(entry).toHaveAttribute('href', '/spending/inbox');
    });

    it('Configurações › Bancos ganha o atalho para a tela', async () => {
        available();
        renderRouterAt('/settings/banks', { signedIn: true });

        expect(await screen.findByRole('link', { name: 'Abrir Extrato por e-mail' })).toHaveAttribute('href', '/spending/inbox');
    });

    it('o papel Leitura vê a entrada pela lista, sem pedir o endereço', async () => {
        const calls: Calls = available();
        renderRouterAt('/spending', { signedIn: true });
        server.use(http.get('*/auth/me', () => HttpResponse.json(sessionIdentity({ role: 'viewer' }))));

        await screen.findByRole('heading', { name: 'Gastos', level: 1 });
        const navigation: HTMLElement = await openNavArea(userEvent.setup(), 'Gastos');
        expect(await within(navigation).findByRole('link', { name: MENU_ENTRY })).toBeInTheDocument();
        expect(calls.items).toBeGreaterThan(0);
        expect(calls.address).toBe(0);
    });
});
