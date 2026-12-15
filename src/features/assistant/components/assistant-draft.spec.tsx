import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { assistantMessage, conversationWith, emptyConversation, pendingTurn } from '../../../../test/fixtures/assistant';
import { server } from '../../../../test/msw/server';
import { renderSummaries } from '../../../../test/render-summaries';
import { TURN_POLL_MS } from '../api/use-turn.query';
import { CopilotPage } from '../pages/copilot-page';
import type { ConversationView, TurnView } from '../types';
import { AssistantLauncher } from './assistant-launcher';

const QUESTION: string = 'Quanto tenho em cada classe?';
const DRAFT: string = 'Sua carteira ainda tem';
const FINAL: string = 'Sua carteira:\n\n| Classe | Valor |\n|---|---|\n| Ações | R$ 100 |';

const STEPS: readonly TurnView[] = [
    pendingTurn({ draft: { text: '', tool: 'portfolio_overview' } }),
    pendingTurn({ draft: { text: '| Classe | Valor |', tool: null } }),
    pendingTurn({ draft: { text: 'Sua carteira:\n\n| Classe | Valor |', tool: null } }),
    pendingTurn({ draft: { text: 'Sua carteira:\n\n| Classe | Valor |\n|---|---|', tool: null } }),
    pendingTurn({
        status: 'done',
        answer: { text: FINAL, source: 'ai', toolsUsed: [], sentAvailable: false, access: 'ok', notice: null, action: null }
    })
];

function pendingConversation(): ConversationView {
    return conversationWith([
        assistantMessage({ id: 'p1', role: 'person', text: QUESTION }),
        assistantMessage({ id: 't1', status: 'pending', text: '', toolsUsed: [] })
    ]);
}

function installStreamingBackend(): void {
    let view: ConversationView = emptyConversation();
    let polls: number = 0;
    server.use(
        http.get('*/assistant/conversations/current', (): Response => HttpResponse.json(view)),
        http.post('*/assistant/turns', (): Response => {
            view = pendingConversation();
            return HttpResponse.json({ turnId: 't1', conversationId: 'conversation-1' }, { status: 202 });
        }),
        http.get('*/assistant/turns/:id', (): Response => {
            const step: TurnView = STEPS[Math.min(polls, STEPS.length - 1)] ?? pendingTurn();
            polls += 1;
            if (step.status === 'done') {
                view = conversationWith([
                    assistantMessage({ id: 'p1', role: 'person', text: QUESTION }),
                    assistantMessage({ id: 't1', text: FINAL, toolsUsed: ['portfolio_overview'] })
                ]);
            }
            return HttpResponse.json(step);
        })
    );
}

function renderDraft(nextPoll: () => Response, refreshed: ConversationView): () => void {
    let release: () => void = (): void => undefined;
    const reload: Promise<void> = new Promise<void>((resolve): void => {
        release = resolve;
    });
    server.use(
        http.get('*/assistant/conversations/current', (): Response => HttpResponse.json(pendingConversation()), { once: true }),
        http.get('*/assistant/conversations/current', async (): Promise<Response> => {
            await reload;
            return HttpResponse.json(refreshed);
        }),
        http.get('*/assistant/turns/:id', (): Response => HttpResponse.json(pendingTurn({ draft: { text: DRAFT, tool: null } })), {
            once: true
        }),
        http.get('*/assistant/turns/:id', nextPoll)
    );
    renderSummaries(<CopilotPage />);
    return release;
}

it('remove o rascunho quando o turno falha antes de recarregar a conversa', async () => {
    const release: () => void = renderDraft(
        (): Response => HttpResponse.json(pendingTurn({ status: 'failed' })),
        conversationWith([assistantMessage({ id: 't1', status: 'failed', text: '' })])
    );
    try {
        expect(await screen.findByText(DRAFT)).toBeInTheDocument();
        await waitFor(() => expect(screen.queryByText(DRAFT)).not.toBeInTheDocument(), { timeout: 1500 });
    } finally {
        release();
    }
    expect(await screen.findByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
});

it('substitui o rascunho recusado pela resposta final antes de recarregar a conversa', async () => {
    const text: string = 'Não consegui confirmar os valores.';
    const turn: TurnView = pendingTurn({
        status: 'done',
        answer: { text, source: 'ai', toolsUsed: [], sentAvailable: false, access: 'ok', notice: null, action: null }
    });
    const release: () => void = renderDraft(
        (): Response => HttpResponse.json(turn),
        conversationWith([assistantMessage({ id: 't1', text })])
    );
    try {
        expect(await screen.findByText(DRAFT)).toBeInTheDocument();
        expect(await screen.findByText(text)).toBeInTheDocument();
        expect(screen.queryByText(DRAFT)).not.toBeInTheDocument();
    } finally {
        release();
    }
    expect(await screen.findByRole('button', { name: 'Não ajudou' })).toBeInTheDocument();
});

it('para de consultar e remove o rascunho quando o turno retorna 404', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let missing: number = 0;
    const release: () => void = renderDraft((): Response => {
        missing += 1;
        const type: string = 'assistant.turn_not_found';
        return HttpResponse.json({ type, title: type, status: 404, detail: type, requestId: 'req-1' }, { status: 404 });
    }, emptyConversation());
    try {
        expect(await screen.findByText(DRAFT)).toBeInTheDocument();
        await act(async (): Promise<void> => {
            await vi.advanceTimersByTimeAsync(TURN_POLL_MS * 4);
        });
        expect.soft(missing).toBe(1);
        expect(screen.queryByText(DRAFT)).not.toBeInTheDocument();
    } finally {
        release();
        vi.useRealTimers();
    }
    await waitFor(() => expect(screen.queryByText(QUESTION)).not.toBeInTheDocument());
});

describe('resposta enquanto é escrita', () => {
    it('mostra o que a Vera consulta, depois o texto aos poucos sem tabela quebrada, e termina na resposta', async () => {
        installStreamingBackend();
        const user: UserEvent = userEvent.setup();
        renderSummaries(<AssistantLauncher />);
        await user.click(await screen.findByRole('button', { name: 'Perguntar à Vera' }));
        await user.type(await screen.findByRole('textbox', { name: 'Sua pergunta' }), `${QUESTION}{Enter}`);

        expect(await screen.findByText('Consultando sua carteira...')).toBeInTheDocument();
        expect(screen.getByRole('log', { name: 'Conversa' })).toHaveAttribute('aria-busy', 'false');
        expect(await screen.findByText('Consultando...')).toBeInTheDocument();
        expect(screen.getByRole('log', { name: 'Conversa' })).toHaveAttribute('aria-busy', 'false');
        expect(await screen.findByText('Sua carteira:')).toBeInTheDocument();
        expect(screen.queryByText('| Classe | Valor |')).not.toBeInTheDocument();
        expect(screen.getByRole('log', { name: 'Conversa' })).toHaveAttribute('aria-busy', 'true');
        const table: HTMLElement = await screen.findByRole('table');
        expect(within(table).getByRole('columnheader', { name: 'Classe' })).toBeInTheDocument();
        expect(await screen.findByRole('cell', { name: /R\$\s100/ }, { timeout: 4000 })).toBeInTheDocument();
        expect(await screen.findByRole('button', { name: 'Não ajudou' })).toBeInTheDocument();
        expect(screen.getByRole('log', { name: 'Conversa' })).toHaveAttribute('aria-busy', 'false');
    });
});
