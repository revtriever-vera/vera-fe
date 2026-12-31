import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { AnyRouter } from '@tanstack/react-router';
import type { QueryClient } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { track } from '@/shared/lib/analytics';
import type { PluggyConnectOptions } from '@/shared/lib/pluggy-connect';
import { conversation } from '../../../test/fixtures/onboarding';
import { statementFile, stubNodeMultipart } from '../../../test/helpers/node-multipart';
import { mockSpendingScript, type SpendingApi } from '../../../test/helpers/onboarding-spending-api';
import { server } from '../../../test/msw/server';
import { lastRenderedClient } from '../../../test/rendered-clients';
import { renderRouterAt } from '../../../test/router';

const widget: { readonly opened: PluggyConnectOptions[] } = vi.hoisted(() => ({ opened: [] as PluggyConnectOptions[] }));

vi.mock('@/shared/lib/pluggy-connect', () => ({
    openPluggyConnect: vi.fn((options: PluggyConnectOptions) => {
        widget.opened.push(options);
        return Promise.resolve({ close: (): Promise<void> => Promise.resolve() });
    })
}));

vi.mock('@/shared/lib/analytics', async (importOriginal: () => Promise<Record<string, unknown>>) => ({
    ...(await importOriginal()),
    track: vi.fn()
}));

const NARROW_WIDTH: number = 390;
const CLIENT_ID: string = '3f9a1c2e-1b2c-4d5e-8f90-123456789abc';
const CLIENT_SECRET: string = 'segredo-de-teste-7c1d9e';
const ITEM_ID: string = '8b2c1d3e-0000-4000-8000-000000000001';
let originalWidth: number = 0;
let consoleSpies: MockInstance[] = [];

beforeEach(async () => {
    await stubNodeMultipart();
    widget.opened.length = 0;
    originalWidth = window.innerWidth;
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: NARROW_WIDTH });
    window.dispatchEvent(new Event('resize'));
    consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((level) => vi.spyOn(console, level));
});

afterEach(() => {
    window.localStorage.clear();
    vi.unstubAllGlobals();
    consoleSpies.forEach((spy: MockInstance) => {
        spy.mockRestore();
    });
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth });
});

async function openChat(): Promise<AnyRouter> {
    const router: AnyRouter = renderRouterAt('/onboarding', { signedIn: true });
    await screen.findByRole('log', { name: 'Conversa com a Vera' });
    return router;
}

async function lastEnabled(name: string): Promise<HTMLElement> {
    let found: HTMLElement | undefined;
    await waitFor(() => {
        found = screen.getAllByRole('button', { name }).find((button: HTMLElement) => !button.hasAttribute('disabled'));
        expect(found).toBeDefined();
    });
    return found as HTMLElement;
}

async function saveCredentials(user: UserEvent): Promise<void> {
    await user.type(await screen.findByLabelText('Client ID'), CLIENT_ID);
    await user.type(screen.getByLabelText('Client Secret'), CLIENT_SECRET);
    await user.click(screen.getByRole('button', { name: 'Salvar com segurança' }));
}

async function openWidget(user: UserEvent): Promise<PluggyConnectOptions> {
    await user.click(await lastEnabled('Conectar banco (Open Finance)'));
    await waitFor(() => {
        expect(widget.opened).toHaveLength(1);
    });
    return widget.opened[0] as PluggyConnectOptions;
}

function cacheText(client: QueryClient | undefined): string {
    const queries: unknown[] =
        client
            ?.getQueryCache()
            .getAll()
            .map((query) => query.state.data) ?? [];
    const mutations: unknown[] =
        client
            ?.getMutationCache()
            .getAll()
            .map((mutation) => mutation.state.variables) ?? [];
    return JSON.stringify([queries, mutations]);
}

function expectSecretNowhere(api: SpendingApi): void {
    expect(document.body.innerHTML).not.toContain(CLIENT_SECRET);
    expect(Array.from(document.querySelectorAll('input'), (input: HTMLInputElement) => input.value)).not.toContain(CLIENT_SECRET);
    expect(JSON.stringify(api.actions)).not.toContain(CLIENT_SECRET);
    expect(cacheText(lastRenderedClient())).not.toContain(CLIENT_SECRET);
    expect(JSON.stringify(vi.mocked(track).mock.calls)).not.toContain(CLIENT_SECRET);
    consoleSpies.forEach((spy: MockInstance) => {
        expect(JSON.stringify(spy.mock.calls)).not.toContain(CLIENT_SECRET);
    });
}

describe('/onboarding: roteiro "Só gastos" pela sincronização automática', () => {
    it('salva a credencial, abre a janela de conexão, registra o banco e grava a meta', async () => {
        const api: SpendingApi = mockSpendingScript();
        const user: UserEvent = userEvent.setup();
        const router: AnyRouter = await openChat();

        await user.click(screen.getByRole('button', { name: 'Meus gastos' }));
        await user.click(await lastEnabled('Sincronização automática'));
        expect(await screen.findByText('Ligar a sincronização automática')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /^Painel/ })).toHaveAttribute('href', 'https://dashboard.pluggy.ai');
        await saveCredentials(user);

        await screen.findByText('Chaves da sincronização automática salvas');
        expect(api.credentials).toEqual([{ clientId: CLIENT_ID, clientSecret: CLIENT_SECRET }]);
        expect(screen.queryByLabelText('Client Secret')).not.toBeInTheDocument();
        expectSecretNowhere(api);

        const options: PluggyConnectOptions = await openWidget(user);
        expect(screen.getByRole('listitem', { current: 'step' })).toHaveTextContent('Na janela que a Vera abrir');
        expect(options.connectorId).toBe(17);
        expect(options.connectToken).toBe('connect-token-1');
        act(() => {
            options.onSuccess(ITEM_ID);
            options.onClose();
        });
        await user.click(await lastEnabled('Combinado'));
        await user.click(await lastEnabled('20% da renda'));
        await user.click(await screen.findByRole('button', { name: 'Ir para o painel' }));

        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/spending');
        });
        expect(api.connectResults).toEqual([{ itemIds: [ITEM_ID] }]);
        expect(api.actions).toEqual([
            { type: 'CHOOSE_MODULES', portfolio: false, spending: true },
            { type: 'SPEND_PATH', path: 'pluggy' },
            { type: 'CREDENTIALS_SAVED' },
            { type: 'PLUGGY_CONNECTED' },
            { type: 'PLUGGY_RANGE' },
            { type: 'GOAL', goalBps: 2000 },
            { type: 'GO_DASHBOARD' }
        ]);
        expectSecretNowhere(api);
    });

    it('abre o guia pela etapa atual, mantém a digitação estável e volta ao fim na janela de conexão', async ({ onTestFinished }) => {
        const scroll: MockInstance = vi.spyOn(HTMLLIElement.prototype, 'scrollIntoView');
        onTestFinished(() => {
            scroll.mockRestore();
        });
        mockSpendingScript();
        const user: UserEvent = userEvent.setup();
        await openChat();
        await user.click(screen.getByRole('button', { name: 'Meus gastos' }));
        await user.click(await lastEnabled('Sincronização automática'));
        const step: HTMLElement = await screen.findByRole('listitem', { current: 'step' });
        expect(scroll.mock.contexts.at(-1)).toBe(step);
        expect(scroll).toHaveBeenLastCalledWith({ block: 'start' });
        scroll.mockClear();
        const field: HTMLElement = screen.getByLabelText('Client ID');
        await user.type(field, CLIENT_ID);
        expect(field).toHaveFocus();
        expect(scroll).not.toHaveBeenCalled();
        await user.type(screen.getByLabelText('Client Secret'), CLIENT_SECRET);
        await user.click(screen.getByRole('button', { name: 'Salvar com segurança' }));
        await lastEnabled('Conectar banco (Open Finance)');
        expect(scroll).toHaveBeenLastCalledWith({ block: 'end' });
    });

    it('retoma no terceiro passo com as etapas anteriores marcadas e os campos vazios', async ({ onTestFinished }) => {
        const scroll: MockInstance = vi.spyOn(HTMLLIElement.prototype, 'scrollIntoView');
        onTestFinished(() => {
            scroll.mockRestore();
        });
        mockSpendingScript();
        const user: UserEvent = userEvent.setup();
        await openChat();
        await user.click(screen.getByRole('button', { name: 'Meus gastos' }));
        await user.click(await lastEnabled('Sincronização automática'));
        await user.click(await screen.findByLabelText('Client ID'));
        await user.paste('Client ID: ' + CLIENT_ID + ' / Client Secret: ' + CLIENT_SECRET);
        expect(screen.getByLabelText('Client Secret')).toHaveValue(CLIENT_SECRET);
        cleanup();
        await openChat();
        expect(await screen.findByLabelText('Client Secret')).toHaveValue('');
        expect(screen.getByRole('checkbox', { name: 'Marcar o passo 1 como feito' })).toBeChecked();
        expect(screen.getByRole('checkbox', { name: 'Marcar o passo 2 como feito' })).toBeChecked();
        expect(screen.getByRole('listitem', { current: 'step' })).toHaveTextContent('Cole as duas chaves');
        expect(scroll.mock.contexts.at(-1)).toBe(screen.getByRole('listitem', { current: 'step' }));
        expect(scroll).toHaveBeenLastCalledWith({ block: 'start' });
        expect(JSON.stringify(Object.entries(window.localStorage))).not.toContain(CLIENT_SECRET);
    });

    it('erro de credencial inválida fica no campo e não avança a conversa', async () => {
        const api: SpendingApi = mockSpendingScript();
        server.use(
            http.put('*/spending/connections/credentials', () =>
                HttpResponse.json(
                    { type: 'connections.invalid_credentials', title: 'x', status: 422, detail: 'x', requestId: null },
                    { status: 422 }
                )
            )
        );
        const user: UserEvent = userEvent.setup();
        await openChat();

        await user.click(screen.getByRole('button', { name: 'Meus gastos' }));
        await user.click(await lastEnabled('Sincronização automática'));
        await saveCredentials(user);

        expect(await screen.findByText(/Credenciais inválidas/)).toBeInTheDocument();
        expect(screen.getByLabelText('Client Secret')).toHaveValue('');
        expect(api.actions.map((action) => action.type)).toEqual(['CHOOSE_MODULES', 'SPEND_PATH']);
        expectSecretNowhere(api);
    });

    it('fechar o widget sem entrar oferece abrir de novo ou mandar o extrato', async () => {
        const api: SpendingApi = mockSpendingScript();
        const user: UserEvent = userEvent.setup();
        await openChat();

        await user.click(screen.getByRole('button', { name: 'Meus gastos' }));
        await user.click(await lastEnabled('Sincronização automática'));
        await saveCredentials(user);
        const options: PluggyConnectOptions = await openWidget(user);
        act(() => {
            options.onClose();
        });

        expect(await screen.findByText('A janela fechou antes de você entrar')).toBeInTheDocument();
        expect(await lastEnabled('Abrir de novo')).toBeInTheDocument();
        await user.click(await lastEnabled('Mandar o extrato'));
        await screen.findByText('De qual banco é o extrato?');
        expect(api.connectResults).toEqual([]);
        expect(api.actions.at(-1)).toEqual({ type: 'SPEND_PATH', path: 'statement' });
    });
});

describe('/onboarding: roteiro "Só gastos" pelo extrato', () => {
    it('escolhe o banco, manda o OFX, escolhe "Revisar agora" e abre a revisão no fim', async () => {
        const api: SpendingApi = mockSpendingScript();
        const user: UserEvent = userEvent.setup();
        const router: AnyRouter = await openChat();

        await user.click(screen.getByRole('button', { name: 'Meus gastos' }));
        await user.click(await lastEnabled('Mandar o extrato'));
        await user.click(await lastEnabled('Nubank'));
        expect(await screen.findByText('Extrato do Nubank')).toBeInTheDocument();
        const zones: HTMLElement[] = screen.getAllByRole('group', { name: 'Enviar o arquivo' });
        fireEvent.drop(zones.at(-1) as HTMLElement, {
            dataTransfer: { files: [statementFile('ofx', 'extrato.ofx', 'application/x-ofx')] }
        });

        await user.click(await lastEnabled('Revisar as 3 agora'));
        await user.click(await lastEnabled('Sem meta por enquanto'));
        await user.click(await screen.findByRole('button', { name: 'Ir para o painel' }));

        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/spending/transactions');
        });
        expect(router.state.location.search).toEqual({ uncategorized: true });
        expect(api.files).toEqual([{ name: 'extrato.ofx', modelConsent: null, enableModule: null }]);
        expect(api.actions.slice(1)).toEqual([
            { type: 'SPEND_PATH', path: 'statement' },
            { type: 'PICK_BANK', bank: 'nubank' },
            { type: 'REVIEW_UNCATEGORIZED', now: true },
            { type: 'GOAL', goalBps: null },
            { type: 'GO_DASHBOARD' }
        ]);
    });

    it('PDF: "Permitir este envio" reenvia o mesmo arquivo e a conferência mostra os totais', async () => {
        const api: SpendingApi = mockSpendingScript();
        const user: UserEvent = userEvent.setup();
        await openChat();

        await user.click(screen.getByRole('button', { name: 'Meus gastos' }));
        await user.click(await lastEnabled('Mandar o extrato'));
        await user.click(await lastEnabled('Nubank'));
        const zones: HTMLElement[] = await screen.findAllByRole('group', { name: 'Enviar o arquivo' });
        fireEvent.drop(zones.at(-1) as HTMLElement, { dataTransfer: { files: [statementFile('pdf', 'extrato.pdf', 'application/pdf')] } });
        await user.click(await lastEnabled('Permitir este envio'));

        const sample: HTMLElement = await screen.findByRole('table', { name: 'Algumas transações que eu li' });
        expect(within(sample).getByText('Mercado Pão de Açúcar')).toBeInTheDocument();
        expect(screen.getByText('38')).toBeInTheDocument();
        expect(screen.getByText('R$ 4.823,50')).toBeInTheDocument();
        expect(screen.getByText('De 01/10/2026 a 31/10/2026')).toBeInTheDocument();
        expect(screen.getByText('E mais 36 transações no arquivo.')).toBeInTheDocument();
        expect(screen.getByText('1 página ficou sem leitura.')).toBeInTheDocument();
        await user.click(await lastEnabled('Salvar nos gastos'));

        await screen.findByText(/Separei todas por categoria/);
        expect(api.files).toEqual([
            { name: 'extrato.pdf', modelConsent: null, enableModule: null },
            { name: 'extrato.pdf', modelConsent: 'true', enableModule: null }
        ]);
        expect(api.actions.at(-1)).toEqual({ type: 'CONFIRM_STATEMENT' });
    });

    it('extrato com Gastos desligado: "Ligar Gastos e ler" reenvia o arquivo com enableModule=spending', async () => {
        const api: SpendingApi = mockSpendingScript(conversation({ step: 'target', modules: { portfolio: true, spending: false } }));
        const user: UserEvent = userEvent.setup();
        await openChat();

        await user.upload(screen.getByLabelText('Arquivo para enviar à Vera'), statementFile('ofx', 'extrato.ofx', 'application/x-ofx'));
        await user.click(await lastEnabled('Ligar Gastos e ler'));

        await screen.findByText(/3 ficaram sem categoria/);
        expect(api.files).toEqual([
            { name: 'extrato.ofx', modelConsent: null, enableModule: null },
            { name: 'extrato.ofx', modelConsent: null, enableModule: 'spending' }
        ]);
    });
});
