import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { AnyRouter } from '@tanstack/react-router';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { emptyConversation } from '../../../test/fixtures/assistant';
import { sessionIdentity } from '../../../test/fixtures/auth';
import { manualTransaction } from '../../../test/fixtures/spending';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

const EXAMPLE: string = 'Gastei R$ 32 no almoço';
const TRANSACTIONS: string = '/spending/transactions';
const MANUAL: string = 'Lançar gasto';

async function openEmpty(path: string, role: 'editor' | 'viewer' = 'editor'): Promise<AnyRouter> {
    const router: AnyRouter = renderRouterAt(path, { signedIn: true });
    server.use(http.get('*/auth/me', (): Response => HttpResponse.json(sessionIdentity({ role }))));
    await screen.findByRole('heading', { name: 'Nenhum gasto por aqui ainda' });
    return router;
}

describe('primeiro gasto', () => {
    it('editor lança o primeiro gasto em Transações e vê o mês do lançamento sem filtros', async () => {
        const user: UserEvent = userEvent.setup();
        server.use(
            http.post('*/spending/transactions', (): Response =>
                HttpResponse.json(manualTransaction({ date: '2026-10-02' }), { status: 201 })
            )
        );
        const router: AnyRouter = await openEmpty(`${TRANSACTIONS}?month=2026-09&direction=in`);
        await user.click(screen.getByRole('button', { name: MANUAL }));
        await screen.findByLabelText('O que foi');
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: MANUAL });
        await user.type(within(dialog).getByLabelText('Valor'), '80');
        await user.type(within(dialog).getByLabelText('O que foi'), 'Feira de domingo');
        await user.click(within(dialog).getByRole('button', { name: MANUAL }));
        await waitFor(() => {
            expect(router.state.location.search).toEqual({ month: '2026-10' });
        });
        expect(await screen.findByRole('button', { name: 'Desfazer' })).toBeInTheDocument();
    });

    it('quem só lê não vê lançamento nem exemplo em Transações vazia', async () => {
        await openEmpty(TRANSACTIONS, 'viewer');
        await screen.findByRole('button', { name: 'Perguntar à Vera' });
        expect(screen.queryByRole('button', { name: MANUAL })).not.toBeInTheDocument();
        expect(screen.queryByRole('link', { name: /Gastei/ })).not.toBeInTheDocument();
    });

    it.each(['/spending', TRANSACTIONS])('%s abre o exemplo editável no copiloto sem enviar', async (path: string) => {
        const user: UserEvent = userEvent.setup();
        const sent: unknown[] = [];
        server.use(
            http.post('*/assistant/turns', async ({ request }): Promise<Response> => {
                sent.push(await request.json());
                return HttpResponse.json({ turnId: 'turn-1', conversationId: 'conversation-1' }, { status: 202 });
            })
        );
        await openEmpty(path);
        await user.click(await screen.findByRole('link', { name: /Gastei R\$ 32 no almoço/ }));
        const question: HTMLElement = await screen.findByRole('textbox', { name: 'Sua pergunta' });
        expect(question).toHaveValue(EXAMPLE);
        expect(question).toHaveFocus();
        await user.type(question, ' ontem');
        expect(sent).toEqual([]);
        await user.click(screen.getByRole('button', { name: 'Enviar' }));
        await waitFor(() => {
            expect(sent).toEqual([{ text: `${EXAMPLE} ontem`, screen: { path: '/copilot' } }]);
        });
        expect(question).toHaveValue('');
    });

    it.each(['/spending', TRANSACTIONS])('%s oferece alvos de pelo menos 44 px para lançar e abrir o exemplo', async (path: string) => {
        await openEmpty(path);
        expect(screen.getByRole('button', { name: MANUAL })).toHaveClass('min-h-11', 'min-w-11');
        expect(await screen.findByRole('link', { name: /Gastei R\$ 32 no almoço/ })).toHaveClass('min-h-11', 'min-w-11');
    });

    it('mantém o lançamento manual sem sugerir um copiloto desligado', async () => {
        server.use(http.get('*/assistant/conversations/current', (): Response => HttpResponse.json(emptyConversation({ enabled: false }))));
        await openEmpty(TRANSACTIONS);
        expect(screen.getByRole('button', { name: MANUAL })).toBeEnabled();
        expect(screen.queryByRole('link', { name: /Gastei/ })).not.toBeInTheDocument();
    });
});
