import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { AnyRouter } from '@tanstack/react-router';
import { http, HttpResponse } from 'msw';
import type { ConversationView, MessageView } from '@/features/assistant/types';
import { assistantMessage, conversationWith, emptyConversation, pendingTurn } from '../../../test/fixtures/assistant';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

const QUESTION: MessageView = assistantMessage({ id: 'p1', role: 'person', text: 'Quanto eu gastei em novembro?' });
const ANSWER: MessageView = assistantMessage({ id: 'v1', text: 'Você gastou R$ 3.200,00 em novembro.' });

interface Backend {
    readonly bodies: unknown[];
    readonly deleted: string[];
}

function serve(initial: ConversationView): Backend {
    const backend: Backend = { bodies: [], deleted: [] };
    let view: ConversationView = initial;
    server.use(
        http.get('*/assistant/conversations/current', (): Response => HttpResponse.json(view)),
        http.post('*/assistant/turns', async ({ request }): Promise<Response> => {
            const body: unknown = await request.json();
            backend.bodies.push(body);
            const text: string = (body as { readonly text: string }).text;
            view = conversationWith([
                assistantMessage({ id: 'p2', role: 'person', text }),
                assistantMessage({ id: 't2', text: 'Ela soma o aporte pelas metas.' })
            ]);
            return HttpResponse.json({ turnId: 't2', conversationId: 'conversation-1' }, { status: 202 });
        }),
        http.get('*/assistant/turns/:id', (): Response => HttpResponse.json(pendingTurn({ status: 'done' }))),
        http.delete('*/assistant/conversations/:id', ({ params }): Response => {
            backend.deleted.push(String(params['id']));
            view = emptyConversation();
            return new HttpResponse(null, { status: 204 });
        })
    );
    return backend;
}

describe('copiloto em tela cheia', () => {
    it('mostra a conversa atual, foca o campo e esconde o botão flutuante', async () => {
        serve(conversationWith([QUESTION, ANSWER]));
        renderRouterAt('/copilot', { signedIn: true });

        expect(await screen.findByRole('heading', { level: 1, name: 'Copiloto' })).toBeInTheDocument();
        const log: HTMLElement = await screen.findByRole('log', { name: 'Conversa' });
        expect(within(log).getByText('Você gastou R$ 3.200,00 em novembro.')).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: 'Sua pergunta' })).toHaveFocus();
        expect(screen.queryByRole('button', { name: 'Perguntar à Vera' })).not.toBeInTheDocument();
    });

    it('sem conversa, cumprimenta com quatro sugestões e envia a escolhida com a tela do copiloto', async () => {
        const backend: Backend = serve(emptyConversation());
        const user: UserEvent = userEvent.setup();
        renderRouterAt('/copilot', { signedIn: true });

        expect(await screen.findByRole('heading', { name: 'Oi, como posso ajudar?' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Nova conversa' })).not.toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Onde devo aportar este mês?' }));

        expect(await screen.findByText('Ela soma o aporte pelas metas.')).toBeInTheDocument();
        expect(backend.bodies).toEqual([{ text: 'Onde devo aportar este mês?', screen: { path: '/copilot' } }]);
    });

    it('Enter envia o que foi escrito e Shift+Enter quebra a linha', async () => {
        const backend: Backend = serve(emptyConversation());
        const user: UserEvent = userEvent.setup();
        renderRouterAt('/copilot', { signedIn: true });

        const field: HTMLElement = await screen.findByRole('textbox', { name: 'Sua pergunta' });
        await user.type(field, 'Primeira linha{Shift>}{Enter}{/Shift}segunda{Enter}');

        expect(await screen.findByText('Ela soma o aporte pelas metas.')).toBeInTheDocument();
        expect(backend.bodies).toEqual([{ text: 'Primeira linha\nsegunda', screen: { path: '/copilot' } }]);
    });

    it('nova conversa apaga a atual depois de confirmar e volta às sugestões', async () => {
        const backend: Backend = serve(conversationWith([QUESTION, ANSWER]));
        const user: UserEvent = userEvent.setup();
        renderRouterAt('/copilot', { signedIn: true });

        await user.click(await screen.findByRole('button', { name: 'Nova conversa' }));
        const dialog: HTMLElement = await screen.findByRole('dialog');
        await user.click(within(dialog).getByRole('button', { name: 'Apagar conversa' }));

        expect(await screen.findByRole('heading', { name: 'Oi, como posso ajudar?' })).toBeInTheDocument();
        expect(screen.queryByText('Você gastou R$ 3.200,00 em novembro.')).not.toBeInTheDocument();
        expect(backend.deleted).toEqual(['conversation-1']);
    });

    it('com o copiloto desligado, diz que está desligado em vez do chat', async () => {
        serve(emptyConversation({ enabled: false }));
        renderRouterAt('/copilot', { signedIn: true });

        expect(await screen.findByRole('heading', { name: 'O copiloto está desligado' })).toBeInTheDocument();
        expect(screen.queryByRole('textbox', { name: 'Sua pergunta' })).not.toBeInTheDocument();
    });

    it('do painel lateral, abrir em tela inteira leva à rota com a mesma conversa', async () => {
        serve(conversationWith([QUESTION, ANSWER]));
        const user: UserEvent = userEvent.setup();
        const router: AnyRouter = renderRouterAt('/net-worth', { signedIn: true });

        await user.click(await screen.findByRole('button', { name: 'Perguntar à Vera' }));
        await user.click(await screen.findByRole('link', { name: 'Abrir em tela inteira' }));

        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/copilot');
        });
        expect(screen.queryByRole('region', { name: 'Perguntar à Vera' })).not.toBeInTheDocument();
        expect(await screen.findByText('Você gastou R$ 3.200,00 em novembro.')).toBeInTheDocument();
    });
});
