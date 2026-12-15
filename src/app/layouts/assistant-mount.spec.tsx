import { screen, waitFor } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { expect, it } from 'vitest';
import { QueryProvider } from '@/app/providers/query-provider';
import type { ActionSummary } from '@/features/assistant/types';
import { DeleteTransactionButton } from '@/features/spending/transactions/components/delete-transaction-button';
import type { TransactionView } from '@/features/spending/types';
import { actionSummary, actionView, assistantMessage, conversationWith } from '../../../test/fixtures/assistant';
import { manualTransaction } from '../../../test/fixtures/spending';
import { server } from '../../../test/msw/server';
import { renderSummaries } from '../../../test/render-summaries';
import { AssistantMount } from './assistant-mount';

function serveExpense(transaction: TransactionView): void {
    let action: ActionSummary = actionSummary({
        tool: 'transaction_create',
        summary: 'Lançar R$ 45,00 em Mercado?',
        expense: { amountMinor: 4500, currency: transaction.currency, date: transaction.date, description: transaction.description }
    });
    server.use(
        http.get('*/assistant/conversations/current', (): Response =>
            HttpResponse.json(conversationWith([assistantMessage({ text: '', action })]))
        ),
        http.get('*/assistant/actions/action-1', (): Response => HttpResponse.json(actionView(action))),
        http.post('*/assistant/actions/action-1/confirm', (): Response => {
            action = { ...action, status: 'confirmed', resultText: 'Lançado: R$ 45,00 em Mercado.', reference: transaction.id };
            return HttpResponse.json(action);
        }),
        http.delete(`*/spending/transactions/${transaction.id}`, (): Response => {
            action = { ...action, status: 'undone', resultText: null, reference: null };
            return new HttpResponse(null, { status: 204 });
        })
    );
}

it('reabre o copiloto com Desfeito após apagar em Transações o gasto que acabou de confirmar', async (): Promise<void> => {
    const transaction: TransactionView = manualTransaction({ description: 'Mercado', amountMinor: -4500, date: '2026-11-25' });
    serveExpense(transaction);
    const user: UserEvent = userEvent.setup();
    renderSummaries(
        <QueryProvider>
            <AssistantMount />
            <DeleteTransactionButton transaction={transaction} />
        </QueryProvider>
    );
    await user.click(await screen.findByRole('button', { name: 'Perguntar à Vera' }));
    const confirm: HTMLElement = await screen.findByRole('button', { name: 'Confirmar' });
    await waitFor((): void => {
        expect(confirm).toBeEnabled();
    });
    await user.click(confirm);
    await screen.findByText('Feito');
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Apagar Mercado' }));
    await user.click(await screen.findByRole('button', { name: 'Apagar lançamento' }));
    await screen.findByText('Lançamento apagado.');
    await user.click(screen.getByRole('button', { name: 'Perguntar à Vera' }));
    const history: HTMLElement = await screen.findByRole('log');
    expect(history).toHaveTextContent('Desfeito');
    expect(history).toHaveTextContent('R$ 45,00 em 25/11/2026');
    expect(history).not.toHaveTextContent(/Feito|Lançado/);
    expect(screen.queryByRole('button', { name: 'Desfazer' })).not.toBeInTheDocument();
});
