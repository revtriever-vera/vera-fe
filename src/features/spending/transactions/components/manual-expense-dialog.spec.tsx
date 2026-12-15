import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { AnyRouter } from '@tanstack/react-router';
import { http, HttpResponse } from 'msw';
import { manualTransaction, spendingSettings } from '../../../../../test/fixtures/spending';
import { server } from '../../../../../test/msw/server';
import { renderRouterAt } from '../../../../../test/router';

interface ExpenseApi {
    readonly bodies: unknown[];
    readonly deleted: string[];
}

function installExpenseApi(response: () => Response = (): Response => HttpResponse.json(manualTransaction(), { status: 201 })): ExpenseApi {
    const api: ExpenseApi = { bodies: [], deleted: [] };
    server.use(
        http.post('*/spending/transactions', async ({ request }): Promise<Response> => {
            api.bodies.push(await request.json());
            return response();
        }),
        http.delete('*/spending/transactions/:id', ({ params }): Response => {
            api.deleted.push(String(params['id']));
            return new HttpResponse(null, { status: 204 });
        })
    );
    return api;
}

async function openDialog(): Promise<{ user: UserEvent; router: AnyRouter; dialog: HTMLElement }> {
    const user: UserEvent = userEvent.setup();
    const router: AnyRouter = renderRouterAt('/spending', { signedIn: true });
    await user.click(await screen.findByRole('button', { name: 'Lançar gasto' }));
    await screen.findByLabelText('Valor');
    const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Lançar gasto' });
    return { user, router, dialog };
}

async function fillAndSubmit(user: UserEvent, dialog: HTMLElement, amount: string, description: string): Promise<void> {
    await user.type(within(dialog).getByLabelText('Valor'), amount);
    await user.type(within(dialog).getByLabelText('O que foi'), description);
    await user.click(within(dialog).getByRole('button', { name: 'Lançar gasto' }));
}

function atMonthChange(timezone?: string): void {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-01T01:00:00Z') });
    server.use(http.get('*/spending/settings', () => HttpResponse.json({ ...spendingSettings(), timezone })));
}

afterEach(() => {
    vi.useRealTimers();
});

it.each([
    ['America/Sao_Paulo', '30/11/2026', '2026-11-30'],
    ['Asia/Tokyo', '01/12/2026', '2026-12-01'],
    [undefined, '30/11/2026', '2026-11-30']
] as const)('na virada do mês mostra e envia o dia da conta com fuso %s', async (timezone, displayed, date) => {
    atMonthChange(timezone);
    const api: ExpenseApi = installExpenseApi(() => HttpResponse.json(manualTransaction({ date }), { status: 201 }));
    const { user, router, dialog } = await openDialog();
    await waitFor(() => {
        expect(within(dialog).getByLabelText('Valor')).toHaveFocus();
    });
    expect(within(dialog).getByLabelText('Dia')).toHaveValue(displayed);
    expect(within(dialog).getByText('Automática')).toBeInTheDocument();
    await fillAndSubmit(user, dialog, '30', ' Mercado ');
    await waitFor(() => {
        expect(screen.queryByRole('dialog', { name: 'Lançar gasto' })).not.toBeInTheDocument();
    });
    expect(api.bodies).toEqual([{ amountMinor: 3000, description: 'Mercado', categoryId: null, date }]);
    expect(await screen.findByText(/^Gasto lançado: R\$\s80,00 em Feira de domingo$/)).toBeInTheDocument();
    await waitFor(() => {
        expect(router.state.location.search).toEqual({ month: date.slice(0, 7) });
    });
});

describe('lançar gasto à mão: caminho feliz', () => {
    it('aceita o primeiro dia da janela de 90 dias no fuso da conta e envia a data escolhida', async () => {
        atMonthChange('America/Sao_Paulo');
        const api: ExpenseApi = installExpenseApi();
        const { user, dialog } = await openDialog();
        await user.clear(within(dialog).getByLabelText('Dia'));
        await user.type(within(dialog).getByLabelText('Dia'), '01092026');
        await fillAndSubmit(user, dialog, '12,5', 'Uber');
        await waitFor(() => {
            expect(api.bodies).toEqual([{ amountMinor: 1250, description: 'Uber', categoryId: null, date: '2026-09-01' }]);
        });
    });

    it('desfazer no aviso apaga o lançamento', async () => {
        const api: ExpenseApi = installExpenseApi();
        const { user, dialog } = await openDialog();

        await fillAndSubmit(user, dialog, '30', 'Mercado');
        await user.click(await screen.findByRole('button', { name: 'Desfazer' }));

        expect(await screen.findByText('Lançamento desfeito')).toBeInTheDocument();
        expect(api.deleted).toEqual(['tx-manual']);
    });
});

describe('lançar gasto à mão: erros', () => {
    it('sem valor e sem descrição, aponta os dois campos e não chama a API', async () => {
        const api: ExpenseApi = installExpenseApi();
        const { user, dialog } = await openDialog();

        await user.click(within(dialog).getByRole('button', { name: 'Lançar gasto' }));

        expect(await within(dialog).findByText('Informe um valor maior que zero')).toBeInTheDocument();
        expect(within(dialog).getByText('Informe o que foi o gasto')).toBeInTheDocument();
        expect(api.bodies).toEqual([]);
    });

    it('dia recusado pela API aparece no campo do dia', async () => {
        installExpenseApi(() =>
            HttpResponse.json(
                {
                    type: 'transactions.invalid_manual_expense',
                    title: 'x',
                    status: 422,
                    detail: 'd',
                    requestId: null,
                    meta: { reason: 'future' }
                },
                { status: 422 }
            )
        );
        const { user, dialog } = await openDialog();

        await fillAndSubmit(user, dialog, '30', 'Mercado');

        expect(await within(dialog).findByText('Escolha um dia dos últimos 90 dias, até hoje')).toBeInTheDocument();
    });

    it('módulo desligado mostra o aviso dentro do diálogo, que continua aberto', async () => {
        installExpenseApi(() =>
            HttpResponse.json({ type: 'transactions.spending_off', title: 'x', status: 409, detail: 'd', requestId: null }, { status: 409 })
        );
        const { user, dialog } = await openDialog();

        await fillAndSubmit(user, dialog, '30', 'Mercado');

        expect(await within(dialog).findByRole('alert')).toHaveTextContent(
            'Gastos está desligado nesta conta. Ligue em Configurações para lançar gastos.'
        );
        expect(within(dialog).getByLabelText('O que foi')).toHaveValue('Mercado');
    });

    it('cancelar fecha sem lançar', async () => {
        const api: ExpenseApi = installExpenseApi();
        const { user, dialog } = await openDialog();

        await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));

        expect(screen.queryByRole('dialog', { name: 'Lançar gasto' })).not.toBeInTheDocument();
        expect(api.bodies).toEqual([]);
    });
});

it('permite tentar outra vez quando não consegue obter o fuso da conta', async () => {
    const user: UserEvent = userEvent.setup();
    server.use(http.get('*/spending/settings', () => HttpResponse.json({ type: 'settings.failed' }, { status: 503 })));
    renderRouterAt('/spending/transactions', { signedIn: true });
    await screen.findByRole('heading', { name: 'Nenhum gasto por aqui ainda' });
    await user.click(await screen.findByRole('button', { name: 'Lançar gasto' }));
    const retry: HTMLElement = await screen.findByRole('button', { name: 'Tentar de novo' });
    expect(screen.queryByLabelText('Dia')).toBeNull();
    server.use(http.get('*/spending/settings', () => HttpResponse.json(spendingSettings())));
    await user.click(retry);
    expect(await screen.findByLabelText('Dia')).toBeEnabled();
});

it('marca hoje no calendário pelo fuso da conta e impede escolher o dia seguinte', async () => {
    atMonthChange('America/Sao_Paulo');
    const { user, dialog } = await openDialog();
    await user.click(within(dialog).getByRole('button', { name: 'Abrir calendário de dia' }));
    expect(await screen.findByRole('button', { current: 'date' })).toHaveAccessibleName('30 de novembro de 2026');
    expect(screen.getByRole('button', { name: '1 de dezembro de 2026' })).toBeDisabled();
});
