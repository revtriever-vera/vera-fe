import { screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { assistantMessage, conversationWith, emptyConversation, pendingTurn } from '../../../../test/fixtures/assistant';
import { server } from '../../../../test/msw/server';
import { renderSummaries } from '../../../../test/render-summaries';
import type { ConversationView, TurnView } from '../types';
import { AssistantLauncher } from './assistant-launcher';

const QUESTION: string = 'Quanto tenho em cada classe?';
const FINAL: string = 'Sua carteira:\n\n| Classe | Valor |\n|---|---|\n| Ações | R$ 100 |';

const STEPS: readonly TurnView[] = [
    pendingTurn({ draft: { text: '', tool: 'portfolio_overview' } }),
    pendingTurn({ draft: { text: 'Sua carteira:\n\n| Classe | Valor |', tool: null } }),
    pendingTurn({ draft: { text: 'Sua carteira:\n\n| Classe | Valor |\n|---|---|', tool: null } }),
    pendingTurn({
        status: 'done',
        answer: { text: FINAL, source: 'ai', toolsUsed: [], sentAvailable: false, access: 'ok', notice: null, action: null }
    })
];

function installStreamingBackend(): void {
    let view: ConversationView = emptyConversation();
    let polls: number = 0;
    server.use(
        http.get('*/assistant/conversations/current', (): Response => HttpResponse.json(view)),
        http.post('*/assistant/turns', (): Response => {
            view = conversationWith([
                assistantMessage({ id: 'p1', role: 'person', text: QUESTION }),
                assistantMessage({ id: 't1', status: 'pending', text: '', toolsUsed: [] })
            ]);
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

describe('resposta enquanto é escrita', () => {
    it('mostra o que a Vera consulta, depois o texto aos poucos sem tabela quebrada, e termina na resposta', async () => {
        installStreamingBackend();
        const user: UserEvent = userEvent.setup();
        renderSummaries(<AssistantLauncher />);
        await user.click(await screen.findByRole('button', { name: 'Perguntar à Vera' }));
        await user.type(await screen.findByRole('textbox', { name: 'Sua pergunta' }), `${QUESTION}{Enter}`);

        expect(await screen.findByText('Consultando sua carteira...')).toBeInTheDocument();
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
