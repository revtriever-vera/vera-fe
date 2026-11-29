import { afterEach, describe, expect, it, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { sessionIdentity } from '../../../../../test/fixtures/auth';
import {
    canonicalAccounts,
    canonicalTransactions,
    cashAccount,
    manualTransaction,
    transactionView
} from '../../../../../test/fixtures/spending';
import { mockTransactionsApi, type TransactionsApi } from '../../../../../test/helpers/transactions-api';
import { server } from '../../../../../test/msw/server';
import { renderRouterAt } from '../../../../../test/router';
import type { AccountsResponse, TransactionsResponse } from '../../types';

const PATH: string = '/spending/transactions?month=2026-09';
const DELETE_MANUAL: string = 'Apagar Feira de domingo';

function withManual(): TransactionsResponse {
    const canonical: TransactionsResponse = canonicalTransactions();
    return { ...canonical, data: [manualTransaction(), ...canonical.data] };
}

function withCash(): AccountsResponse {
    return { accounts: [...canonicalAccounts().accounts, cashAccount()] };
}

function rowOf(text: string): HTMLElement {
    const row: HTMLElement | null = screen.getByText(text).closest('tr');
    if (row === null) {
        throw new Error(`linha de ${text} não encontrada`);
    }
    return row;
}

function narrow(): void {
    vi.stubGlobal('matchMedia', (query: string) => ({
        matches: query.includes('max-width: 639px'),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn()
    }));
}

afterEach(() => {
    vi.unstubAllGlobals();
});

async function loaded(): Promise<void> {
    await screen.findByText('IFOOD *RESTAURANTE SABOR');
}

function totalsText(): string | null {
    return screen.getByLabelText('Totais do filtro').textContent;
}

async function openDelete(user: UserEvent): Promise<HTMLElement> {
    await user.click(await screen.findByRole('button', { name: DELETE_MANUAL }));
    return screen.findByRole('dialog', { name: 'Apagar este lançamento?' });
}

describe('/spending/transactions: lançamento à mão', () => {
    it('mostra o selo e o Apagar só na linha à mão', async () => {
        mockTransactionsApi({ transactions: withManual(), accounts: withCash() });
        renderRouterAt(PATH, { signedIn: true });
        await loaded();

        const manual: HTMLElement = rowOf('Feira de domingo');
        expect(within(manual).getByText('à mão')).toBeInTheDocument();
        expect(within(manual).getByRole('button', { name: DELETE_MANUAL })).toBeInTheDocument();
        expect(within(manual).getByText('Dinheiro')).toBeInTheDocument();
        const bank: HTMLElement = rowOf('IFOOD *RESTAURANTE SABOR');
        expect(within(bank).queryByText('à mão')).not.toBeInTheDocument();
        expect(within(bank).queryByRole('button', { name: /^Apagar/ })).not.toBeInTheDocument();
        expect(screen.getAllByRole('button', { name: /^Apagar/ })).toHaveLength(1);
    });

    it('apaga depois de confirmar, avisa e atualiza a lista e os totais', async () => {
        const api: TransactionsApi = mockTransactionsApi({ transactions: withManual(), accounts: withCash() });
        const user: UserEvent = userEvent.setup();
        renderRouterAt(PATH, { signedIn: true });
        await loaded();
        const count: number = api.state.length;
        expect(totalsText()).toContain(`${String(count)} transações`);

        const dialog: HTMLElement = await openDelete(user);
        expect(within(dialog).getByText(/^R\$\s80,00 · Feira de domingo · 27\/09\/2026\. O lançamento sai da lista/)).toBeInTheDocument();
        await user.click(within(dialog).getByRole('button', { name: 'Apagar lançamento' }));

        expect(await screen.findByText('Lançamento apagado.')).toBeInTheDocument();
        expect(api.deletes).toEqual(['tx-manual']);
        await waitFor(() => {
            expect(screen.queryByText('Feira de domingo')).not.toBeInTheDocument();
        });
        expect(totalsText()).toContain(`${String(count - 1)} transações`);
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('cancelar fecha a confirmação sem apagar', async () => {
        const api: TransactionsApi = mockTransactionsApi({ transactions: withManual(), accounts: withCash() });
        const user: UserEvent = userEvent.setup();
        renderRouterAt(PATH, { signedIn: true });
        await loaded();

        const dialog: HTMLElement = await openDelete(user);
        await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(api.deletes).toEqual([]);
        expect(rowOf('Feira de domingo')).toBeInTheDocument();
    });

    it.each([
        ['transactions.transaction_not_manual', 409],
        ['transactions.transaction_not_found', 404]
    ])('o erro %s mostra a mensagem e mantém a linha', async (type: string, status: number) => {
        const api: TransactionsApi = mockTransactionsApi({
            transactions: withManual(),
            accounts: withCash(),
            deleteFailure: { type, status }
        });
        const user: UserEvent = userEvent.setup();
        renderRouterAt(PATH, { signedIn: true });
        await loaded();

        const dialog: HTMLElement = await openDelete(user);
        await user.click(within(dialog).getByRole('button', { name: 'Apagar lançamento' }));

        expect(await screen.findByText('Não foi possível apagar este lançamento.')).toBeInTheDocument();
        expect(screen.getByText('Atualize a página para ver a lista como está agora.')).toBeInTheDocument();
        expect(api.deletes).toEqual(['tx-manual']);
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(within(rowOf('Feira de domingo')).getByRole('button', { name: DELETE_MANUAL })).toBeInTheDocument();
    });

    it('quem só lê vê o selo, sem o Apagar', async () => {
        mockTransactionsApi({ transactions: withManual(), accounts: withCash() });
        renderRouterAt(PATH, { signedIn: true });
        server.use(http.get('*/auth/me', () => HttpResponse.json(sessionIdentity({ role: 'viewer' }))));
        await loaded();

        expect(within(rowOf('Feira de domingo')).getByText('à mão')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /^Apagar/ })).not.toBeInTheDocument();
    });

    it('em 390 px o cartão à mão tem o selo e o Apagar', async () => {
        mockTransactionsApi({ transactions: withManual(), accounts: withCash() });
        narrow();
        const user: UserEvent = userEvent.setup();
        renderRouterAt(PATH, { signedIn: true });

        const card: HTMLElement = (await screen.findByText('Feira de domingo')).closest('li') ?? document.body;
        expect(within(card).getByText('à mão')).toBeInTheDocument();
        await user.click(within(card).getByRole('button', { name: DELETE_MANUAL }));

        expect(await screen.findByRole('dialog', { name: 'Apagar este lançamento?' })).toBeInTheDocument();
    });

    it('a conta Dinheiro aparece no filtro de contas', async () => {
        mockTransactionsApi({ transactions: withManual(), accounts: withCash() });
        const user: UserEvent = userEvent.setup();
        renderRouterAt(PATH, { signedIn: true });
        await loaded();

        await user.click(screen.getByRole('combobox', { name: 'Conta' }));

        expect(await screen.findByRole('option', { name: 'Dinheiro' })).toBeInTheDocument();
    });
});

describe('/spending/transactions: API sem lançamento à mão', () => {
    it('com o fixture atual a lista não ganha selo nem Apagar', async () => {
        mockTransactionsApi();
        renderRouterAt(PATH, { signedIn: true });
        await loaded();

        expect(screen.queryByText('à mão')).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /^Apagar/ })).not.toBeInTheDocument();
    });

    it('uma origem desconhecida não quebra a linha', async () => {
        mockTransactionsApi();
        const canonical: TransactionsResponse = canonicalTransactions();
        const future: Record<string, unknown> = { ...transactionView({ id: 'tx-future', description: 'COMPRA NOVA' }), source: 'voice' };
        server.use(http.get('*/spending/transactions', () => HttpResponse.json({ ...canonical, data: [future, ...canonical.data] })));
        renderRouterAt(PATH, { signedIn: true });

        const row: HTMLElement = (await screen.findByText('COMPRA NOVA')).closest('tr') ?? document.body;
        expect(within(row).queryByText('à mão')).not.toBeInTheDocument();
        expect(within(row).queryByRole('button', { name: /^Apagar/ })).not.toBeInTheDocument();
        expect(screen.getByText('IFOOD *RESTAURANTE SABOR')).toBeInTheDocument();
    });
});
