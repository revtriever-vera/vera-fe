import { act, screen, waitFor, type RenderResult } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { QueryProvider } from '@/app/providers/query-provider';
import { actionSummary, actionView, assistantMessage, conversationWith } from '../../../../test/fixtures/assistant';
import { server } from '../../../../test/msw/server';
import { renderSummaries } from '../../../../test/render-summaries';
import { CopilotPage } from '../pages/copilot-page';
import type { ActionSummary } from '../types';
import { AssistantLauncher } from './assistant-launcher';

const INTRO: string = 'Confira os dados do gasto.';
const PROPOSAL: string = 'Lançar R$ 45,00 em Mercado, hoje, na conta Dinheiro?';
const RESULT: string = 'Lançado: R$ 45,00 em Mercado, hoje.';
const OPEN: ActionSummary = actionSummary({
    tool: 'transaction_create',
    summary: PROPOSAL,
    expense: { amountMinor: 4500, currency: 'BRL', date: '2026-11-25', description: 'Mercado' }
});
const CONFIRMED: ActionSummary = { ...OPEN, status: 'confirmed', resultText: RESULT, reference: 'tx-45' };

function serveExpense(initial: ActionSummary = OPEN, legacy: boolean = false): void {
    let action: ActionSummary = initial;
    server.use(
        http.get('*/assistant/conversations/current', (): Response => {
            const text: string = legacy ? PROPOSAL : action.status === 'open' ? INTRO : '';
            return HttpResponse.json(conversationWith([assistantMessage({ text, action })]));
        }),
        http.get('*/assistant/actions/action-1', (): Response => HttpResponse.json(actionView(action))),
        http.post('*/assistant/actions/action-1/confirm', (): Response => {
            action = CONFIRMED;
            return HttpResponse.json(action);
        }),
        http.delete('*/spending/transactions/tx-45', (): Response => {
            action = { ...OPEN, status: 'undone' };
            return new HttpResponse(null, { status: 204 });
        })
    );
}

async function openPanel(user: UserEvent): Promise<void> {
    await user.click(await screen.findByRole('button', { name: 'Perguntar à Vera' }));
}

async function loadChat(user: UserEvent): Promise<RenderResult> {
    const view: RenderResult = renderSummaries(
        <QueryProvider>
            <AssistantLauncher />
        </QueryProvider>
    );
    await openPanel(user);
    return view;
}

async function confirm(user: UserEvent): Promise<void> {
    const button: HTMLElement = await screen.findByRole('button', { name: 'Confirmar' });
    await waitFor((): void => {
        expect(button).toBeEnabled();
    });
    await user.click(button);
    await screen.findByText('Feito');
}

function expectUndone(): void {
    const history: HTMLElement = screen.getByRole('log');
    expect(history).toHaveTextContent('Desfeito');
    expect(history).toHaveTextContent('R$ 45,00');
    expect(history).toHaveTextContent('25/11/2026');
    expect(screen.queryByText('Feito')).not.toBeInTheDocument();
    expect(screen.queryByText(RESULT)).not.toBeInTheDocument();
    expect(screen.queryByText(PROPOSAL)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Desfazer' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ver transações' })).not.toBeInTheDocument();
}

describe('histórico de gastos do copiloto', () => {
    it('substitui Feito por Desfeito na hora e ao reabrir o painel', async () => {
        serveExpense(CONFIRMED);
        const user: UserEvent = userEvent.setup();
        await loadChat(user);
        await user.click(await screen.findByRole('button', { name: 'Desfazer' }));
        await screen.findByText(/Desfeito/);
        expectUndone();
        await user.keyboard('{Escape}');
        await openPanel(user);
        expectUndone();
    });

    it('lançar, desfazer e recarregar preserva Desfeito com valor e data', async () => {
        serveExpense();
        const user: UserEvent = userEvent.setup();
        const page: RenderResult = await loadChat(user);
        await confirm(user);
        await user.click(await screen.findByRole('button', { name: 'Desfazer' }));
        await screen.findByText(/Desfeito/);
        page.unmount();
        await loadChat(user);
        expectUndone();
    });

    it('confirmar e recarregar mantém Feito e Desfazer sem a pergunta antiga', async () => {
        serveExpense(OPEN, true);
        const user: UserEvent = userEvent.setup();
        const page: RenderResult = await loadChat(user);
        await confirm(user);
        page.unmount();
        await loadChat(user);
        expect(await screen.findByText('Feito')).toBeInTheDocument();
        expect(screen.getByText(RESULT)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Desfazer' })).toBeEnabled();
        expect(screen.queryByText('Desfeito')).not.toBeInTheDocument();
        expect(screen.queryByText(PROPOSAL)).not.toBeInTheDocument();
    });
});

it('em tela cheia só o gasto confirmado oferece Desfazer ao lado de um gasto desfeito', async () => {
    const undone: ActionSummary = {
        ...OPEN,
        id: 'action-2',
        status: 'undone',
        summary: 'Lançar R$ 12,50 em Café?',
        expense: { amountMinor: 1250, currency: 'BRL', date: '2026-11-24', description: 'Café' }
    };
    server.use(
        http.get('*/assistant/conversations/current', (): Response =>
            HttpResponse.json(
                conversationWith([
                    assistantMessage({ id: 'first', text: '', action: CONFIRMED }),
                    assistantMessage({ id: 'second', text: '', action: undone })
                ])
            )
        )
    );
    renderSummaries(<CopilotPage />);
    expect(await screen.findByText('Feito')).toBeInTheDocument();
    expect(screen.getByText(RESULT)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Desfazer' })).toBeEnabled();
    expect(screen.getByText('Desfeito')).toBeInTheDocument();
    expect(screen.getByText('R$ 12,50 em 24/11/2026')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ver de novo' })).not.toBeInTheDocument();
});

async function loadExpiringProposal(user: UserEvent): Promise<ActionSummary> {
    const proposal: ActionSummary = { ...OPEN, expiresAt: new Date(Date.now() + 5000).toISOString() };
    serveExpense(proposal);
    await loadChat(user);
    await waitFor((): void => {
        expect(screen.getByRole('button', { name: 'Confirmar' })).toBeEnabled();
    });
    return proposal;
}

async function advancePastDeadline(): Promise<void> {
    await act(async (): Promise<void> => {
        await vi.advanceTimersByTimeAsync(6000);
    });
}

describe('vencimento da proposta de gasto', () => {
    afterEach((): void => {
        vi.useRealTimers();
    });

    it('reconsulta o detalhe ao vencer e respeita uma confirmação feita em outra aba', async (): Promise<void> => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        await loadExpiringProposal(userEvent.setup());
        server.use(http.get('*/assistant/actions/action-1', (): Response => HttpResponse.json(actionView(CONFIRMED))));
        await advancePastDeadline();
        expect(await screen.findByText('Feito')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Desfazer' })).toBeEnabled();
    });

    it.each([
        { scenario: 'ao reabrir o painel', reopen: true, expired: true },
        { scenario: 'com o painel aberto', reopen: false, expired: true },
        { scenario: 'mesmo se a API ainda devolver a proposta aberta', reopen: false, expired: false }
    ])(
        'oferece Ver de novo assim que o prazo vence $scenario',
        async ({ reopen, expired }: { reopen: boolean; expired: boolean }): Promise<void> => {
            vi.useFakeTimers({ shouldAdvanceTime: true });
            const user: UserEvent = userEvent.setup();
            const proposal: ActionSummary = await loadExpiringProposal(user);
            if (reopen) {
                await user.keyboard('{Escape}');
            }
            if (expired) {
                serveExpense({ ...proposal, status: 'expired' });
            }
            await advancePastDeadline();
            if (reopen) {
                await openPanel(user);
            }
            expect(screen.queryByRole('button', { name: 'Confirmar' })).not.toBeInTheDocument();
            expect(screen.queryByRole('button', { name: 'Cancelar' })).not.toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Ver de novo' })).toBeEnabled();
        }
    );
});

describe('proposta de gasto', () => {
    it('mostra uma única confirmação com a introdução da API e com a resposta antiga', async () => {
        const user: UserEvent = userEvent.setup();
        for (const legacy of [false, true]) {
            serveExpense(OPEN, legacy);
            const page: RenderResult = await loadChat(user);
            expect(await screen.findByRole('button', { name: 'Confirmar' })).toBeInTheDocument();
            expect(screen.getAllByText(PROPOSAL)).toHaveLength(1);
            expect(screen.getByText(INTRO)).toBeInTheDocument();
            page.unmount();
        }
    });

    it('se o prazo venceu entre a conversa e o detalhe, oferece Ver de novo sem confirmar', async () => {
        serveExpense();
        server.use(http.get('*/assistant/actions/action-1', (): Response => HttpResponse.json(actionView({ ...OPEN, status: 'expired' }))));
        await loadChat(userEvent.setup());
        expect(await screen.findByText('O prazo para confirmar acabou. Nada foi alterado.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Ver de novo' })).toBeEnabled();
        expect(screen.queryByRole('button', { name: 'Confirmar' })).not.toBeInTheDocument();
        expect(screen.queryByText(PROPOSAL)).not.toBeInTheDocument();
        expect(screen.queryByText(INTRO)).not.toBeInTheDocument();
    });
});
