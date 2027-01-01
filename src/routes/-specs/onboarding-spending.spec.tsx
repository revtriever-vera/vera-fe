import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { AnyRouter } from '@tanstack/react-router';
import type { QueryClient } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import type { ConversationCard, ConversationMessage, OnboardingConversation } from '@/features/onboarding/types';
import { track } from '@/shared/lib/analytics';
import { conversation, message } from '../../../test/fixtures/onboarding';
import { bankConnectCard, PREFER_STATEMENT_CHIP } from '../../../test/fixtures/onboarding-spending';
import { connectionView, notConfiguredCredentials } from '../../../test/fixtures/spending';
import { VALID_CPF_DIGITS } from '../../../test/helpers/connections-api';
import { statementFile, stubNodeMultipart } from '../../../test/helpers/node-multipart';
import { mockSpendingScript, type SpendingApi } from '../../../test/helpers/onboarding-spending-api';
import { problemBody } from '../../../test/helpers/rules-api';
import { server } from '../../../test/msw/server';
import { lastRenderedClient } from '../../../test/rendered-clients';
import { renderRouterAt } from '../../../test/router';

const navigated: { readonly urls: string[] } = vi.hoisted(() => ({ urls: [] as string[] }));

vi.mock(
    '@/features/spending/connections/lib/external-navigation',
    async (): Promise<typeof import('@/features/spending/connections/lib/external-navigation')> => {
        const actual: typeof import('@/features/spending/connections/lib/external-navigation') = await vi.importActual(
            '@/features/spending/connections/lib/external-navigation'
        );
        return {
            ...actual,
            navigateToExternalUrl: (url: string): void => {
                navigated.urls.push(url);
            }
        };
    }
);

vi.mock('@/shared/lib/analytics', async (importOriginal: () => Promise<Record<string, unknown>>) => ({
    ...(await importOriginal()),
    track: vi.fn()
}));

const NARROW_WIDTH: number = 390;
let originalWidth: number = 0;
let consoleSpies: MockInstance[] = [];

beforeEach(async () => {
    await stubNodeMultipart();
    navigated.urls.length = 0;
    originalWidth = window.innerWidth;
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: NARROW_WIDTH });
    window.dispatchEvent(new Event('resize'));
    consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((level) => vi.spyOn(console, level));
});

afterEach(() => {
    vi.useRealTimers();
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

function expectCpfNowhere(api: SpendingApi): void {
    expect(document.body.innerHTML).not.toContain(VALID_CPF_DIGITS);
    expect(JSON.stringify(api.actions)).not.toContain(VALID_CPF_DIGITS);
    expect(cacheText(lastRenderedClient())).not.toContain(VALID_CPF_DIGITS);
    expect(JSON.stringify(vi.mocked(track).mock.calls)).not.toContain(VALID_CPF_DIGITS);
    consoleSpies.forEach((spy: MockInstance) => {
        expect(JSON.stringify(spy.mock.calls)).not.toContain(VALID_CPF_DIGITS);
    });
}

function bankConnectConversation(): ReturnType<typeof conversation> {
    return conversation({
        step: 'bankConnect',
        modules: { portfolio: false, spending: true },
        messages: [
            message('vera', 'Escolha seu banco abaixo para trazer os gastos automaticamente pelo Open Finance.', {
                card: bankConnectCard(),
                chips: [PREFER_STATEMENT_CHIP],
                open: true
            })
        ]
    });
}

describe('/onboarding: roteiro "Só gastos" pela conexão bancária', () => {
    it('abre o modal existente de conectar banco, redireciona e mantém o CPF fora da conversa', async () => {
        const api: SpendingApi = mockSpendingScript(conversation(), {
            authorizationUrl: 'https://bank.example/oauth/onboarding'
        });
        const user: UserEvent = userEvent.setup();
        await openChat();

        await user.click(screen.getByRole('button', { name: 'Meus gastos' }));
        await user.click(await lastEnabled('Sincronização automática'));
        await user.click(await lastEnabled('Conectar banco'));

        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Conectar banco' });
        await user.click(await within(dialog).findByRole('button', { name: /Nubank/ }));
        expect(within(dialog).getByText(/Celcoin/)).toBeInTheDocument();
        await user.type(within(dialog).getByLabelText('CPF'), VALID_CPF_DIGITS);
        await user.click(within(dialog).getByRole('button', { name: 'Continuar para o banco' }));

        await waitFor(() => {
            expect(navigated.urls).toEqual(['https://bank.example/oauth/onboarding']);
        });
        expect(api.started).toEqual([{ connectorId: 612, cpf: VALID_CPF_DIGITS }]);
        expect(api.actions).toEqual([
            { type: 'CHOOSE_MODULES', portfolio: false, spending: true },
            { type: 'SPEND_PATH', path: 'bank' }
        ]);
        expectCpfNowhere(api);
    });

    it('banco simulado sem redirecionamento acompanha a autorização e avança sozinho uma vez só', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const api: SpendingApi = mockSpendingScript(conversation(), { authorizationUrl: null, checkStatus: 'active' });
        const user: UserEvent = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
        const router: AnyRouter = await openChat();

        await user.click(screen.getByRole('button', { name: 'Meus gastos' }));
        await user.click(await lastEnabled('Sincronização automática'));
        await user.click(await lastEnabled('Conectar banco'));

        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Conectar banco' });
        await user.click(await within(dialog).findByRole('button', { name: /Nubank/ }));
        await user.type(within(dialog).getByLabelText('CPF'), VALID_CPF_DIGITS);
        await user.click(within(dialog).getByRole('button', { name: 'Continuar para o banco' }));

        expect(await screen.findByText('Aguardando autorização de Nubank')).toBeInTheDocument();
        await act(async (): Promise<void> => {
            await vi.advanceTimersByTimeAsync(3500);
        });

        expect(await screen.findByText('Banco conectado. Os gastos aparecem aqui assim que chegarem.')).toBeInTheDocument();
        await user.click(await lastEnabled('20% da renda'));
        await user.click(await screen.findByRole('button', { name: 'Ir para o painel' }));

        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/spending');
        });
        expect(api.actions).toEqual([
            { type: 'CHOOSE_MODULES', portfolio: false, spending: true },
            { type: 'SPEND_PATH', path: 'bank' },
            { type: 'BANK_CONNECTED' },
            { type: 'GOAL', goalBps: 2000 },
            { type: 'GO_DASHBOARD' }
        ]);
    });

    it('volta de /bank-return à conversa, avança uma vez só com BANK_CONNECTED e recarregar não repete', async () => {
        const api: SpendingApi = mockSpendingScript(bankConnectConversation(), {
            connections: [connectionView({ id: 'conn-1', connectorName: 'Nubank', status: 'awaiting_authorization', accounts: [] })],
            checkStatus: 'active'
        });
        const user: UserEvent = userEvent.setup();
        const router: AnyRouter = renderRouterAt('/bank-return?connection=conn-1', { signedIn: true });

        expect(await screen.findByText('Nubank conectado')).toBeInTheDocument();
        const backLink: HTMLElement = screen.getByRole('link', { name: 'Voltar à conversa' });
        expect(backLink).toHaveAttribute('href', '/onboarding');
        expect(screen.queryByRole('link', { name: 'Ir para Bancos' })).not.toBeInTheDocument();

        await user.click(backLink);
        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/onboarding');
        });
        expect(await screen.findByText('Última coisa dos gastos: quer uma meta de economia por mês?')).toBeInTheDocument();
        expect(api.actions).toEqual([{ type: 'BANK_CONNECTED' }]);

        renderRouterAt('/onboarding', { signedIn: true });
        expect((await screen.findAllByText('Última coisa dos gastos: quer uma meta de economia por mês?')).length).toBeGreaterThan(0);
        expect(api.actions).toEqual([{ type: 'BANK_CONNECTED' }]);
    });

    it('volta de /bank-return com autorização pendente, acompanha até confirmar e avança uma única vez', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const user: UserEvent = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
        const awaitingConn: ReturnType<typeof connectionView> = connectionView({
            id: 'conn-1',
            connectorName: 'Nubank',
            status: 'awaiting_authorization',
            lastSuccessAt: null,
            accounts: [],
            lastRun: null
        });
        const activeConn: ReturnType<typeof connectionView> = connectionView({
            id: 'conn-1',
            connectorName: 'Nubank',
            status: 'active',
            consentExpiresAt: null
        });
        let confirmed: boolean = false;
        const api: SpendingApi = mockSpendingScript(bankConnectConversation(), { connections: [awaitingConn] });
        server.use(
            http.post('*/spending/connections/:id/check', () => {
                const current: ReturnType<typeof connectionView> = confirmed ? activeConn : awaitingConn;
                api.connections = [current];
                return HttpResponse.json({ connection: current });
            })
        );

        renderRouterAt('/bank-return?connection=conn-1', { signedIn: true });
        await screen.findByText('Aguardando confirmação de Nubank');
        await user.click(screen.getByRole('link', { name: 'Voltar à conversa' }));

        expect(await screen.findByText('Aguardando autorização de Nubank')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Verificar agora' })).toHaveClass('bg-accent-strong');
        expect(screen.getByRole('button', { name: 'Conectar banco' })).toHaveClass('border-border');

        confirmed = true;
        await act(async (): Promise<void> => {
            await vi.advanceTimersByTimeAsync(3500);
        });

        expect(await screen.findByText('Banco conectado. Os gastos aparecem aqui assim que chegarem.')).toBeInTheDocument();
        expect(api.actions).toEqual([{ type: 'BANK_CONNECTED' }]);
    });

    it('recarga com pendência mostra o andamento da conexão mais recente e dispensar não a traz de volta', async () => {
        const older: ReturnType<typeof connectionView> = connectionView({
            id: 'conn-old',
            connectorName: 'Itaú',
            status: 'awaiting_authorization',
            lastSuccessAt: null,
            accounts: [],
            lastRun: null
        });
        const newer: ReturnType<typeof connectionView> = connectionView({
            id: 'conn-new',
            connectorName: 'Nubank',
            status: 'awaiting_authorization',
            lastSuccessAt: null,
            accounts: [],
            lastRun: null
        });
        mockSpendingScript(bankConnectConversation(), { connections: [older, newer] });
        const user: UserEvent = userEvent.setup();
        await openChat();

        expect(await screen.findByText('Aguardando autorização de Nubank')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Verificar agora' })).toHaveClass('bg-accent-strong');
        expect(screen.getByRole('button', { name: 'Conectar banco' })).toHaveClass('border-border');

        await user.click(screen.getByRole('button', { name: 'Fechar aviso' }));
        expect(screen.queryByText('Aguardando autorização de Nubank')).not.toBeInTheDocument();
        expect(await screen.findByText('Aguardando autorização de Itaú')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Fechar aviso' }));
        expect(screen.queryByText('Aguardando autorização de Itaú')).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Verificar agora' })).not.toBeInTheDocument();

        const client: QueryClient | undefined = lastRenderedClient();
        await act(async (): Promise<void> => {
            await client?.invalidateQueries({ queryKey: ['spending', 'connections'] });
        });
        expect(screen.queryByText('Aguardando autorização de Nubank')).not.toBeInTheDocument();
        expect(screen.queryByText('Aguardando autorização de Itaú')).not.toBeInTheDocument();
    });

    it('iniciar uma conexão nova não é substituído por uma lista vencida com outra pendência', async () => {
        const older: ReturnType<typeof connectionView> = connectionView({
            id: 'conn-old',
            connectorName: 'Itaú',
            status: 'awaiting_authorization',
            lastSuccessAt: null,
            accounts: [],
            lastRun: null
        });
        mockSpendingScript(bankConnectConversation(), { connections: [older], authorizationUrl: null });
        server.use(
            http.get('*/spending/connections', () => HttpResponse.json({ credentials: notConfiguredCredentials(), connections: [older] }))
        );
        const user: UserEvent = userEvent.setup();
        await openChat();

        expect(await screen.findByText('Aguardando autorização de Itaú')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Conectar banco' }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Conectar banco' });
        await user.click(await within(dialog).findByRole('button', { name: /Nubank/ }));
        await user.type(within(dialog).getByLabelText('CPF'), VALID_CPF_DIGITS);
        await user.click(within(dialog).getByRole('button', { name: 'Continuar para o banco' }));

        expect(await screen.findByText('Aguardando autorização de Nubank')).toBeInTheDocument();

        const client: QueryClient | undefined = lastRenderedClient();
        await act(async (): Promise<void> => {
            await client?.invalidateQueries({ queryKey: ['spending', 'connections'] });
        });
        expect(screen.getByText('Aguardando autorização de Nubank')).toBeInTheDocument();
        expect(screen.queryByText('Aguardando autorização de Itaú')).not.toBeInTheDocument();
    });

    it('falha no envio de BANK_CONNECTED mostra Continuar no lugar de Conectar banco e avança no clique sem segunda conexão', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const user: UserEvent = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
        const activeConn: ReturnType<typeof connectionView> = connectionView({
            id: 'conn-1',
            connectorName: 'Nubank',
            status: 'active',
            consentExpiresAt: null
        });
        const api: SpendingApi = mockSpendingScript(bankConnectConversation(), { connections: [activeConn] });
        let attempts: number = 0;
        server.use(
            http.post('*/onboarding/conversation/actions', () => {
                attempts += 1;
                if (attempts === 1) {
                    return HttpResponse.json(
                        { type: 'core.unexpected', title: 'x', status: 500, detail: 'x', requestId: null },
                        { status: 500 }
                    );
                }
                return undefined;
            })
        );

        await openChat();

        expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível concluir agora');
        const continueButton: HTMLElement = await screen.findByRole('button', { name: 'Continuar' });
        expect(screen.queryByRole('button', { name: 'Conectar banco' })).not.toBeInTheDocument();

        await act(async (): Promise<void> => {
            await vi.advanceTimersByTimeAsync(15_000);
        });
        expect(attempts).toBe(1);

        await user.click(continueButton);

        expect(await screen.findByText('Banco conectado. Os gastos aparecem aqui assim que chegarem.')).toBeInTheDocument();
        expect(attempts).toBe(2);
        expect(api.started).toEqual([]);
        expect(api.actions).toEqual([{ type: 'BANK_CONNECTED' }]);
    });

    it('resposta ainda não recebi com cartão novo não entra em laço automático para a mesma conexão', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const activeConn: ReturnType<typeof connectionView> = connectionView({
            id: 'conn-1',
            connectorName: 'Nubank',
            status: 'active',
            consentExpiresAt: null
        });
        let current: OnboardingConversation = bankConnectConversation();
        let posts: number = 0;
        mockSpendingScript(current, { connections: [activeConn] });
        server.use(
            http.get('*/spending/connections', () =>
                HttpResponse.json({ credentials: notConfiguredCredentials(), connections: [activeConn] })
            ),
            http.post('*/onboarding/conversation/actions', () => {
                posts += 1;
                current = {
                    ...current,
                    messages: [
                        ...current.messages.map((item: ConversationMessage): ConversationMessage =>
                            item.payload === undefined ? item : { ...item, payload: { ...item.payload, open: false } }
                        ),
                        message('vera', 'Ainda não recebi a autorização do banco.', {
                            card: bankConnectCard(),
                            chips: [PREFER_STATEMENT_CHIP],
                            open: true
                        })
                    ]
                };
                return HttpResponse.json(current);
            })
        );

        await openChat();

        expect(await screen.findByText('Ainda não recebi a autorização do banco.')).toBeInTheDocument();
        await act(async (): Promise<void> => {
            await vi.advanceTimersByTimeAsync(10_000);
        });
        expect(posts).toBe(1);
        expect(screen.getByRole('button', { name: 'Continuar' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Conectar banco' })).not.toBeInTheDocument();
    });

    it('envio que falha mantém Continuar depois de remontar o cartão ao sair e voltar, e avança no clique', async () => {
        const activeConn: ReturnType<typeof connectionView> = connectionView({
            id: 'conn-1',
            connectorName: 'Nubank',
            status: 'active',
            consentExpiresAt: null
        });
        const api: SpendingApi = mockSpendingScript(bankConnectConversation(), { connections: [activeConn] });
        let attempts: number = 0;
        server.use(
            http.post('*/onboarding/conversation/actions', () => {
                attempts += 1;
                if (attempts === 1) {
                    return HttpResponse.json(
                        { type: 'core.unexpected', title: 'x', status: 500, detail: 'x', requestId: null },
                        { status: 500 }
                    );
                }
                return undefined;
            })
        );
        const user: UserEvent = userEvent.setup();
        const router: AnyRouter = await openChat();

        expect(await screen.findByRole('button', { name: 'Continuar' })).toBeInTheDocument();
        expect(attempts).toBe(1);

        await act(async (): Promise<void> => {
            await router.navigate({ to: '/settings/$tab', params: { tab: 'banks' } });
        });
        await screen.findByRole('region', { name: 'Bancos conectados' });

        await act(async (): Promise<void> => {
            await router.navigate({ to: '/onboarding' });
        });
        const continueButton: HTMLElement = await screen.findByRole('button', { name: 'Continuar' });
        expect(screen.queryByRole('button', { name: 'Conectar banco' })).not.toBeInTheDocument();
        expect(attempts).toBe(1);

        await user.click(continueButton);

        expect(await screen.findByText('Banco conectado. Os gastos aparecem aqui assim que chegarem.')).toBeInTheDocument();
        expect(attempts).toBe(2);
        expect(api.started).toEqual([]);
        expect(api.actions).toEqual([{ type: 'BANK_CONNECTED' }]);
    });

    it('escolhe extrato, volta para a sincronização com o banco já conectado e segue por Continuar', async () => {
        const activeConn: ReturnType<typeof connectionView> = connectionView({
            id: 'conn-1',
            connectorName: 'Nubank',
            status: 'active',
            consentExpiresAt: null
        });
        let current: OnboardingConversation = bankConnectConversation();
        const sentTypes: string[] = [];
        let bankConnectedAttempts: number = 0;
        mockSpendingScript(current, { connections: [activeConn] });
        server.use(
            http.get('*/onboarding/conversation', () => HttpResponse.json(current)),
            http.post('*/onboarding/conversation/actions', async ({ request }) => {
                const action: { type: string; path?: string } = (await request.json()) as { type: string; path?: string };
                sentTypes.push(action.type);
                const closed: ConversationMessage[] = current.messages.map((item: ConversationMessage): ConversationMessage =>
                    item.payload === undefined ? item : { ...item, payload: { ...item.payload, open: false } }
                );
                if (action.type === 'BANK_CONNECTED') {
                    bankConnectedAttempts += 1;
                    if (bankConnectedAttempts === 1) {
                        return HttpResponse.json(
                            { type: 'core.unexpected', title: 'x', status: 500, detail: 'x', requestId: null },
                            { status: 500 }
                        );
                    }
                    current = {
                        ...current,
                        step: 'goal',
                        messages: [...closed, message('vera', 'Banco conectado. Os gastos aparecem aqui assim que chegarem.')]
                    };
                    return HttpResponse.json(current);
                }
                if (action.type === 'SPEND_PATH' && action.path === 'statement') {
                    current = {
                        ...current,
                        step: 'statementBank',
                        messages: [
                            ...closed,
                            message('vera', 'De qual banco é o extrato?', {
                                chips: [{ id: 'back.bank', label: 'Voltar à sincronização', action: { type: 'SPEND_PATH', path: 'bank' } }],
                                open: true
                            })
                        ]
                    };
                    return HttpResponse.json(current);
                }
                current = {
                    ...current,
                    step: 'bankConnect',
                    messages: [
                        ...closed,
                        message('vera', 'Escolha seu banco abaixo.', {
                            card: bankConnectCard(),
                            chips: [PREFER_STATEMENT_CHIP],
                            open: true
                        })
                    ]
                };
                return HttpResponse.json(current);
            })
        );
        const user: UserEvent = userEvent.setup();
        await openChat();

        expect(await screen.findByRole('button', { name: 'Continuar' })).toBeInTheDocument();
        await user.click(await lastEnabled('Prefiro mandar o extrato'));
        await user.click(await lastEnabled('Voltar à sincronização'));

        const continueButton: HTMLElement = await screen.findByRole('button', { name: 'Continuar' });
        expect(screen.queryByRole('button', { name: 'Conectar banco' })).not.toBeInTheDocument();
        expect(bankConnectedAttempts).toBe(1);

        await user.click(continueButton);

        expect(await screen.findByText('Banco conectado. Os gastos aparecem aqui assim que chegarem.')).toBeInTheDocument();
        expect(bankConnectedAttempts).toBe(2);
        expect(sentTypes).toEqual(['BANK_CONNECTED', 'SPEND_PATH', 'SPEND_PATH', 'BANK_CONNECTED']);
    });

    it('sair e limpar o cache da sessão não carrega a guarda de envio para outra conta', async () => {
        const activeConn: ReturnType<typeof connectionView> = connectionView({
            id: 'conn-1',
            connectorName: 'Nubank',
            status: 'active',
            consentExpiresAt: null
        });
        const api: SpendingApi = mockSpendingScript(bankConnectConversation(), { connections: [activeConn] });
        let attempts: number = 0;
        server.use(
            http.post('*/onboarding/conversation/actions', () => {
                attempts += 1;
                if (attempts === 1) {
                    return HttpResponse.json(
                        { type: 'core.unexpected', title: 'x', status: 500, detail: 'x', requestId: null },
                        { status: 500 }
                    );
                }
                return undefined;
            })
        );
        const router: AnyRouter = await openChat();

        expect(await screen.findByRole('button', { name: 'Continuar' })).toBeInTheDocument();
        expect(attempts).toBe(1);

        await act(async (): Promise<void> => {
            await router.navigate({ to: '/settings/$tab', params: { tab: 'banks' } });
        });
        const client: QueryClient | undefined = lastRenderedClient();
        act(() => {
            client?.removeQueries();
        });
        await act(async (): Promise<void> => {
            await router.navigate({ to: '/onboarding' });
        });

        expect(await screen.findByText('Banco conectado. Os gastos aparecem aqui assim que chegarem.')).toBeInTheDocument();
        expect(attempts).toBe(2);
        expect(api.actions).toEqual([{ type: 'BANK_CONNECTED' }]);
    });

    it('não oferece Conectar banco enquanto carrega ou em erro inicial, e tenta de novo ao clicar', async () => {
        let releaseFirst: (() => void) | null = null;
        let gets: number = 0;
        const activeConn: ReturnType<typeof connectionView> = connectionView({
            id: 'conn-1',
            connectorName: 'Nubank',
            status: 'active',
            consentExpiresAt: null
        });
        const api: SpendingApi = mockSpendingScript(bankConnectConversation(), { connections: [activeConn] });
        server.use(
            http.get('*/spending/connections', async () => {
                gets += 1;
                if (gets === 1) {
                    await new Promise<void>((resolve: () => void): void => {
                        releaseFirst = resolve;
                    });
                    return HttpResponse.json(
                        { type: 'core.unexpected', title: 'x', status: 500, detail: 'x', requestId: null },
                        { status: 500 }
                    );
                }
                return HttpResponse.json({ credentials: notConfiguredCredentials(), connections: [activeConn] });
            })
        );
        const user: UserEvent = userEvent.setup();
        await openChat();

        expect(await screen.findByText('Carregando as conexões')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Conectar banco' })).not.toBeInTheDocument();

        act(() => {
            releaseFirst?.();
        });

        expect(await screen.findByText('Não foi possível carregar as conexões.')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Conectar banco' })).not.toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));

        expect(await screen.findByText('Banco conectado. Os gastos aparecem aqui assim que chegarem.')).toBeInTheDocument();
        expect(gets).toBe(2);
        expect(api.actions).toEqual([{ type: 'BANK_CONNECTED' }]);
    });

    it('mantém os dados já carregados quando uma nova consulta de conexões falha', async () => {
        const awaitingConn: ReturnType<typeof connectionView> = connectionView({
            id: 'conn-1',
            connectorName: 'Nubank',
            status: 'awaiting_authorization',
            lastSuccessAt: null,
            accounts: [],
            lastRun: null
        });
        let gets: number = 0;
        mockSpendingScript(bankConnectConversation(), { connections: [awaitingConn] });
        server.use(
            http.get('*/spending/connections', () => {
                gets += 1;
                if (gets === 1) {
                    return HttpResponse.json({ credentials: notConfiguredCredentials(), connections: [awaitingConn] });
                }
                return HttpResponse.json(
                    { type: 'core.unexpected', title: 'x', status: 500, detail: 'x', requestId: null },
                    { status: 500 }
                );
            })
        );

        await openChat();

        expect(await screen.findByText('Aguardando autorização de Nubank')).toBeInTheDocument();
        const client: QueryClient | undefined = lastRenderedClient();
        await act(async (): Promise<void> => {
            await client?.invalidateQueries({ queryKey: ['spending', 'connections'] });
        });

        expect(gets).toBeGreaterThanOrEqual(2);
        expect(screen.getByText('Aguardando autorização de Nubank')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Verificar agora' })).toBeInTheDocument();
        expect(screen.queryByText('Não foi possível carregar as conexões.')).not.toBeInTheDocument();
    });

    it('pergunta solta que devolve novo cartão bankConnect mantém o acompanhamento da autorização pendente', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const user: UserEvent = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
        const awaitingConn: ReturnType<typeof connectionView> = connectionView({
            id: 'conn-1',
            connectorName: 'Nubank',
            status: 'awaiting_authorization',
            lastSuccessAt: null,
            accounts: [],
            lastRun: null
        });
        const activeConn: ReturnType<typeof connectionView> = connectionView({
            id: 'conn-1',
            connectorName: 'Nubank',
            status: 'active',
            consentExpiresAt: null
        });
        let confirmed: boolean = false;
        let current: OnboardingConversation = bankConnectConversation();
        const api: SpendingApi = mockSpendingScript(current, { connections: [awaitingConn] });
        server.use(
            http.post('*/spending/connections/:id/check', () => {
                const next: ReturnType<typeof connectionView> = confirmed ? activeConn : awaitingConn;
                api.connections = [next];
                return HttpResponse.json({ connection: next });
            }),
            http.post('*/onboarding/conversation/actions', async ({ request }) => {
                const action: { type: string } = (await request.clone().json()) as { type: string };
                if (action.type === 'TEXT') {
                    current = {
                        ...current,
                        messages: [
                            ...current.messages.map((item: ConversationMessage): ConversationMessage =>
                                item.payload === undefined ? item : { ...item, payload: { ...item.payload, open: false } }
                            ),
                            message('person', 'É seguro?'),
                            message('vera', 'Sim, é só leitura.', {
                                card: bankConnectCard(),
                                chips: [PREFER_STATEMENT_CHIP],
                                open: true
                            })
                        ]
                    };
                    return HttpResponse.json(current);
                }
                return undefined;
            })
        );

        await openChat();
        expect(await screen.findByText('Aguardando autorização de Nubank')).toBeInTheDocument();

        await user.type(screen.getByRole('textbox', { name: 'Mensagem para a Vera' }), 'É seguro?{Enter}');
        expect(await screen.findByText('Sim, é só leitura.')).toBeInTheDocument();
        expect(screen.getByText('Aguardando autorização de Nubank')).toBeInTheDocument();

        confirmed = true;
        await act(async (): Promise<void> => {
            await vi.advanceTimersByTimeAsync(3500);
        });

        expect(await screen.findByText('Banco conectado. Os gastos aparecem aqui assim que chegarem.')).toBeInTheDocument();
        expect(api.actions).toEqual([{ type: 'BANK_CONNECTED' }]);
    });

    it('dispensar o andamento e fazer uma pergunta solta mantém o andamento dispensado no cartão remontado', async () => {
        const awaitingConn: ReturnType<typeof connectionView> = connectionView({
            id: 'conn-1',
            connectorName: 'Nubank',
            status: 'awaiting_authorization',
            lastSuccessAt: null,
            accounts: [],
            lastRun: null
        });
        let current: OnboardingConversation = bankConnectConversation();
        mockSpendingScript(current, { connections: [awaitingConn] });
        server.use(
            http.post('*/onboarding/conversation/actions', async ({ request }) => {
                const action: { type: string } = (await request.clone().json()) as { type: string };
                if (action.type === 'TEXT') {
                    current = {
                        ...current,
                        messages: [
                            ...current.messages.map((item: ConversationMessage): ConversationMessage =>
                                item.payload === undefined ? item : { ...item, payload: { ...item.payload, open: false } }
                            ),
                            message('person', 'É seguro?'),
                            message('vera', 'Sim, é só leitura.', {
                                card: bankConnectCard(),
                                chips: [PREFER_STATEMENT_CHIP],
                                open: true
                            })
                        ]
                    };
                    return HttpResponse.json(current);
                }
                return undefined;
            })
        );
        const user: UserEvent = userEvent.setup();
        await openChat();

        expect(await screen.findByText('Aguardando autorização de Nubank')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Fechar aviso' }));
        expect(screen.queryByText('Aguardando autorização de Nubank')).not.toBeInTheDocument();

        await user.type(screen.getByRole('textbox', { name: 'Mensagem para a Vera' }), 'É seguro?{Enter}');

        expect(await screen.findByText('Sim, é só leitura.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Conectar banco' })).toBeInTheDocument();
        expect(screen.queryByText('Aguardando autorização de Nubank')).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Verificar agora' })).not.toBeInTheDocument();
    });

    it('com duas pendentes, escolher a mais antiga e fazer pergunta solta mantém o acompanhamento nela', async () => {
        const older: ReturnType<typeof connectionView> = connectionView({
            id: 'conn-old',
            connectorName: 'Itaú',
            status: 'awaiting_authorization',
            lastSuccessAt: null,
            accounts: [],
            lastRun: null
        });
        const newer: ReturnType<typeof connectionView> = connectionView({
            id: 'conn-new',
            connectorName: 'Nubank',
            status: 'awaiting_authorization',
            lastSuccessAt: null,
            accounts: [],
            lastRun: null
        });
        let current: OnboardingConversation = bankConnectConversation();
        mockSpendingScript(current, { connections: [older, newer] });
        server.use(
            http.post('*/onboarding/conversation/actions', async ({ request }) => {
                const action: { type: string } = (await request.clone().json()) as { type: string };
                if (action.type === 'TEXT') {
                    current = {
                        ...current,
                        messages: [
                            ...current.messages.map((item: ConversationMessage): ConversationMessage =>
                                item.payload === undefined ? item : { ...item, payload: { ...item.payload, open: false } }
                            ),
                            message('person', 'É seguro?'),
                            message('vera', 'Sim, é só leitura.', {
                                card: bankConnectCard(),
                                chips: [PREFER_STATEMENT_CHIP],
                                open: true
                            })
                        ]
                    };
                    return HttpResponse.json(current);
                }
                return undefined;
            })
        );
        const user: UserEvent = userEvent.setup();
        await openChat();

        expect(await screen.findByText('Aguardando autorização de Nubank')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Conectar banco' }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Conectar banco' });
        await user.click(await within(dialog).findByRole('button', { name: /Itaú/ }));
        await user.click(await within(dialog).findByRole('button', { name: 'Ver conexão em andamento' }));

        expect(await screen.findByText('Aguardando autorização de Itaú')).toBeInTheDocument();

        await user.type(screen.getByRole('textbox', { name: 'Mensagem para a Vera' }), 'É seguro?{Enter}');

        expect(await screen.findByText('Sim, é só leitura.')).toBeInTheDocument();
        expect(screen.getByText('Aguardando autorização de Itaú')).toBeInTheDocument();
        expect(screen.queryByText('Aguardando autorização de Nubank')).not.toBeInTheDocument();
    });

    it('com duas pendentes, quando a escolhida vence e há pergunta solta, a outra aparece com Verificar agora', async () => {
        const older: ReturnType<typeof connectionView> = connectionView({
            id: 'conn-old',
            connectorName: 'Itaú',
            status: 'awaiting_authorization',
            lastSuccessAt: null,
            accounts: [],
            lastRun: null
        });
        const newer: ReturnType<typeof connectionView> = connectionView({
            id: 'conn-new',
            connectorName: 'Nubank',
            status: 'awaiting_authorization',
            lastSuccessAt: null,
            accounts: [],
            lastRun: null
        });
        let current: OnboardingConversation = bankConnectConversation();
        const api: SpendingApi = mockSpendingScript(current, { connections: [older, newer] });
        server.use(
            http.post('*/onboarding/conversation/actions', async ({ request }) => {
                const action: { type: string } = (await request.clone().json()) as { type: string };
                if (action.type === 'TEXT') {
                    current = {
                        ...current,
                        messages: [
                            ...current.messages.map((item: ConversationMessage): ConversationMessage =>
                                item.payload === undefined ? item : { ...item, payload: { ...item.payload, open: false } }
                            ),
                            message('person', 'É seguro?'),
                            message('vera', 'Sim, é só leitura.', {
                                card: bankConnectCard(),
                                chips: [PREFER_STATEMENT_CHIP],
                                open: true
                            })
                        ]
                    };
                    return HttpResponse.json(current);
                }
                return undefined;
            })
        );
        const user: UserEvent = userEvent.setup();
        await openChat();

        expect(await screen.findByText('Aguardando autorização de Nubank')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Conectar banco' }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Conectar banco' });
        await user.click(await within(dialog).findByRole('button', { name: /Itaú/ }));
        await user.click(await within(dialog).findByRole('button', { name: 'Ver conexão em andamento' }));
        expect(await screen.findByText('Aguardando autorização de Itaú')).toBeInTheDocument();

        api.connections = [{ ...older, status: 'expired' }, newer];
        const client: QueryClient | undefined = lastRenderedClient();
        await act(async (): Promise<void> => {
            await client?.invalidateQueries({ queryKey: ['spending', 'connections'] });
        });

        await user.type(screen.getByRole('textbox', { name: 'Mensagem para a Vera' }), 'É seguro?{Enter}');

        expect(await screen.findByText('Sim, é só leitura.')).toBeInTheDocument();
        expect(screen.getByText('Aguardando autorização de Nubank')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Verificar agora' })).toBeInTheDocument();
    });

    it('dispensar uma pendência e iniciar outra mostra a nova conexão e mantém após pergunta solta', async () => {
        const older: ReturnType<typeof connectionView> = connectionView({
            id: 'conn-old',
            connectorName: 'Itaú',
            status: 'awaiting_authorization',
            lastSuccessAt: null,
            accounts: [],
            lastRun: null
        });
        let current: OnboardingConversation = bankConnectConversation();
        mockSpendingScript(current, { connections: [older], authorizationUrl: 'https://bank.example/oauth/onboarding' });
        server.use(
            http.post('*/onboarding/conversation/actions', async ({ request }) => {
                const action: { type: string } = (await request.clone().json()) as { type: string };
                if (action.type === 'TEXT') {
                    current = {
                        ...current,
                        messages: [
                            ...current.messages.map((item: ConversationMessage): ConversationMessage =>
                                item.payload === undefined ? item : { ...item, payload: { ...item.payload, open: false } }
                            ),
                            message('person', 'É seguro?'),
                            message('vera', 'Sim, é só leitura.', {
                                card: bankConnectCard(),
                                chips: [PREFER_STATEMENT_CHIP],
                                open: true
                            })
                        ]
                    };
                    return HttpResponse.json(current);
                }
                return undefined;
            })
        );
        const user: UserEvent = userEvent.setup();
        await openChat();

        expect(await screen.findByText('Aguardando autorização de Itaú')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Fechar aviso' }));
        expect(screen.queryByText('Aguardando autorização de Itaú')).not.toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Conectar banco' }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Conectar banco' });
        await user.click(await within(dialog).findByRole('button', { name: /Nubank/ }));
        await user.type(within(dialog).getByLabelText('CPF'), VALID_CPF_DIGITS);
        await user.click(within(dialog).getByRole('button', { name: 'Continuar para o banco' }));

        await waitFor(() => {
            expect(navigated.urls).toEqual(['https://bank.example/oauth/onboarding']);
        });
        await user.keyboard('{Escape}');

        expect(await screen.findByText('Aguardando autorização de Nubank')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Verificar agora' })).toBeInTheDocument();

        await user.type(screen.getByRole('textbox', { name: 'Mensagem para a Vera' }), 'É seguro?{Enter}');
        expect(await screen.findByText('Sim, é só leitura.')).toBeInTheDocument();
        expect(screen.getByText('Aguardando autorização de Nubank')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Verificar agora' })).toBeInTheDocument();
    });

    it('escolher de novo uma conexão dispensada remove a dispensa dela', async () => {
        const older: ReturnType<typeof connectionView> = connectionView({
            id: 'conn-old',
            connectorName: 'Itaú',
            status: 'awaiting_authorization',
            lastSuccessAt: null,
            accounts: [],
            lastRun: null
        });
        const newer: ReturnType<typeof connectionView> = connectionView({
            id: 'conn-new',
            connectorName: 'Nubank',
            status: 'awaiting_authorization',
            lastSuccessAt: null,
            accounts: [],
            lastRun: null
        });
        let current: OnboardingConversation = bankConnectConversation();
        const api: SpendingApi = mockSpendingScript(current, { connections: [older, newer] });
        server.use(
            http.post('*/onboarding/conversation/actions', async ({ request }) => {
                const action: { type: string } = (await request.clone().json()) as { type: string };
                if (action.type === 'TEXT') {
                    current = {
                        ...current,
                        messages: [
                            ...current.messages.map((item: ConversationMessage): ConversationMessage =>
                                item.payload === undefined ? item : { ...item, payload: { ...item.payload, open: false } }
                            ),
                            message('person', 'É seguro?'),
                            message('vera', 'Sim, é só leitura.', {
                                card: bankConnectCard(),
                                chips: [PREFER_STATEMENT_CHIP],
                                open: true
                            })
                        ]
                    };
                    return HttpResponse.json(current);
                }
                return undefined;
            })
        );
        const user: UserEvent = userEvent.setup();
        await openChat();

        expect(await screen.findByText('Aguardando autorização de Nubank')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Fechar aviso' }));
        expect(await screen.findByText('Aguardando autorização de Itaú')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Conectar banco' }));
        let dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Conectar banco' });
        await user.click(await within(dialog).findByRole('button', { name: /Nubank/ }));
        await user.click(await within(dialog).findByRole('button', { name: 'Ver conexão em andamento' }));
        expect(await screen.findByText('Aguardando autorização de Nubank')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Conectar banco' }));
        dialog = await screen.findByRole('dialog', { name: 'Conectar banco' });
        await user.click(await within(dialog).findByRole('button', { name: /Itaú/ }));
        await user.click(await within(dialog).findByRole('button', { name: 'Ver conexão em andamento' }));
        expect(await screen.findByText('Aguardando autorização de Itaú')).toBeInTheDocument();

        api.connections = [{ ...older, status: 'expired' }, newer];
        const client: QueryClient | undefined = lastRenderedClient();
        await act(async (): Promise<void> => {
            await client?.invalidateQueries({ queryKey: ['spending', 'connections'] });
        });

        await user.type(screen.getByRole('textbox', { name: 'Mensagem para a Vera' }), 'É seguro?{Enter}');
        expect(await screen.findByText('Sim, é só leitura.')).toBeInTheDocument();
        expect(screen.getByText('Aguardando autorização de Nubank')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Verificar agora' })).toBeInTheDocument();
    });

    it('com duas pendentes, quando a escolhida vence no acompanhamento, a outra aparece, reabre o prazo em Verificar agora e avança uma vez', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const older: ReturnType<typeof connectionView> = connectionView({
            id: 'conn-old',
            connectorName: 'Itaú',
            status: 'awaiting_authorization',
            lastSuccessAt: null,
            accounts: [],
            lastRun: null
        });
        const newer: ReturnType<typeof connectionView> = connectionView({
            id: 'conn-new',
            connectorName: 'Nubank',
            status: 'awaiting_authorization',
            lastSuccessAt: null,
            accounts: [],
            lastRun: null
        });
        const api: SpendingApi = mockSpendingScript(bankConnectConversation(), { connections: [older, newer] });
        const checks: string[] = [];
        let newMode: 'fail' | 'awaiting' | 'active' = 'fail';
        server.use(
            http.post('*/spending/connections/:id/check', ({ params }) => {
                const id: string = String(params['id']);
                checks.push(id);
                if (id === 'conn-new' && newMode === 'fail') {
                    return HttpResponse.json(
                        { type: 'core.unexpected', title: 'x', status: 500, detail: 'x', requestId: null },
                        { status: 500 }
                    );
                }
                const current: ReturnType<typeof connectionView> = api.connections.find((item) => item.id === id) ?? newer;
                const next: ReturnType<typeof connectionView> =
                    id === 'conn-old'
                        ? { ...current, status: 'expired' }
                        : newMode === 'active'
                          ? { ...current, status: 'active', consentExpiresAt: null }
                          : current;
                api.connections = api.connections.map((item) => (item.id === id ? next : item));
                return HttpResponse.json({ connection: next });
            })
        );
        const user: UserEvent = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
        await openChat();

        expect(await screen.findByText('Aguardando autorização de Nubank')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Conectar banco' }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Conectar banco' });
        await user.click(await within(dialog).findByRole('button', { name: /Itaú/ }));
        await user.click(await within(dialog).findByRole('button', { name: 'Ver conexão em andamento' }));
        expect(await screen.findByText('Aguardando autorização de Itaú')).toBeInTheDocument();

        await act(async (): Promise<void> => {
            await vi.advanceTimersByTimeAsync(3500);
        });
        expect(await screen.findByText('Aguardando autorização de Nubank')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Verificar agora' })).toBeInTheDocument();

        await act(async (): Promise<void> => {
            await vi.advanceTimersByTimeAsync(3500);
        });
        expect(checks).toContain('conn-new');

        vi.setSystemTime(Date.now() + 120_000);
        await act(async (): Promise<void> => {
            await vi.advanceTimersByTimeAsync(3500);
        });
        expect(
            await screen.findByText('O banco ainda não confirmou. Verifique de novo em instantes ou autorize de novo.')
        ).toBeInTheDocument();

        newMode = 'awaiting';
        await user.click(screen.getByRole('button', { name: 'Verificar agora' }));
        expect(
            await screen.findByText('Estamos verificando o andamento com o banco. Isso costuma levar poucos instantes.')
        ).toBeInTheDocument();

        newMode = 'active';
        await act(async (): Promise<void> => {
            await vi.advanceTimersByTimeAsync(3500);
        });
        expect(await screen.findByText('Banco conectado. Os gastos aparecem aqui assim que chegarem.')).toBeInTheDocument();
        expect(api.actions).toEqual([{ type: 'BANK_CONNECTED' }]);
    });

    it('com duas pendentes no acompanhamento automático, quando a mais recente vence, a outra assume e avança uma vez ao confirmar', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const older: ReturnType<typeof connectionView> = connectionView({
            id: 'conn-old',
            connectorName: 'Itaú',
            status: 'awaiting_authorization',
            lastSuccessAt: null,
            accounts: [],
            lastRun: null
        });
        const newer: ReturnType<typeof connectionView> = connectionView({
            id: 'conn-new',
            connectorName: 'Nubank',
            status: 'awaiting_authorization',
            lastSuccessAt: null,
            accounts: [],
            lastRun: null
        });
        const api: SpendingApi = mockSpendingScript(bankConnectConversation(), { connections: [older, newer] });
        const checks: string[] = [];
        let expireNewer: boolean = false;
        let confirmOlder: boolean = false;
        server.use(
            http.post('*/spending/connections/:id/check', ({ params }) => {
                const id: string = String(params['id']);
                checks.push(id);
                const current: ReturnType<typeof connectionView> = api.connections.find((item) => item.id === id) ?? older;
                const next: ReturnType<typeof connectionView> =
                    id === 'conn-new' && expireNewer
                        ? { ...current, status: 'expired' }
                        : id === 'conn-old' && confirmOlder
                          ? { ...current, status: 'active', consentExpiresAt: null }
                          : current;
                api.connections = api.connections.map((item) => (item.id === id ? next : item));
                return HttpResponse.json({ connection: next });
            })
        );
        await openChat();

        expect(await screen.findByText('Aguardando autorização de Nubank')).toBeInTheDocument();
        await act(async (): Promise<void> => {
            await vi.advanceTimersByTimeAsync(3500);
        });
        expect(checks).toContain('conn-new');

        expireNewer = true;
        await act(async (): Promise<void> => {
            await vi.advanceTimersByTimeAsync(3500);
        });
        expect(await screen.findByText('Aguardando autorização de Itaú')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Verificar agora' })).toBeInTheDocument();

        confirmOlder = true;
        await act(async (): Promise<void> => {
            await vi.advanceTimersByTimeAsync(3500);
        });
        expect(checks).toContain('conn-old');
        expect(await screen.findByText('Banco conectado. Os gastos aparecem aqui assim que chegarem.')).toBeInTheDocument();
        expect(api.actions).toEqual([{ type: 'BANK_CONNECTED' }]);
    });

    it('cancelar a conexão mantém o cartão e permite cair no extrato', async () => {
        const api: SpendingApi = mockSpendingScript(bankConnectConversation());
        const user: UserEvent = userEvent.setup();
        await openChat();

        await user.click(await lastEnabled('Conectar banco'));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Conectar banco' });
        await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));

        await waitFor(() => {
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        });
        expect(api.actions).toEqual([]);
        expect(await lastEnabled('Conectar banco')).toBeInTheDocument();

        await user.click(await lastEnabled('Prefiro mandar o extrato'));
        expect(await screen.findByText('De qual banco é o extrato?')).toBeInTheDocument();
        expect(api.actions).toEqual([{ type: 'SPEND_PATH', path: 'statement' }]);
    });

    it('conversa salva no passo antigo com cartão legado no histórico não mostra Em breve aqui e usa bankConnect', async () => {
        const legacyCard: ConversationCard = { type: 'credentials' } as unknown as ConversationCard;
        const legacyConnect: ConversationCard = { type: 'legacyConnect' } as unknown as ConversationCard;
        const api: SpendingApi = mockSpendingScript(
            conversation({
                step: 'bankConnect',
                modules: { portfolio: false, spending: true },
                messages: [
                    message('vera', 'Etapa anterior de conexão bancária.', { card: legacyCard, open: false }),
                    message('vera', 'Segunda etapa anterior no histórico.', { card: legacyConnect, open: false }),
                    message('vera', 'Escolha seu banco abaixo para trazer os gastos automaticamente pelo Open Finance.', {
                        card: bankConnectCard(),
                        chips: [PREFER_STATEMENT_CHIP],
                        open: true
                    })
                ]
            }),
            { authorizationUrl: 'https://bank.example/oauth/resumed' }
        );
        const user: UserEvent = userEvent.setup();
        await openChat();

        expect(screen.getByText('Etapa anterior de conexão bancária.')).toBeInTheDocument();
        expect(screen.queryByText('Em breve aqui')).not.toBeInTheDocument();
        expect(screen.queryByLabelText('Client ID')).not.toBeInTheDocument();

        await user.click(await lastEnabled('Conectar banco'));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Conectar banco' });
        await user.click(await within(dialog).findByRole('button', { name: /Nubank/ }));
        await user.type(within(dialog).getByLabelText('CPF'), VALID_CPF_DIGITS);
        await user.click(within(dialog).getByRole('button', { name: 'Continuar para o banco' }));

        await waitFor(() => {
            expect(navigated.urls).toEqual(['https://bank.example/oauth/resumed']);
        });
        expect(api.started).toEqual([{ connectorId: 612, cpf: VALID_CPF_DIGITS }]);
    });

    it('com tentativa vencida sem histórico, escolher o mesmo banco no cartão do primeiro uso vai direto para o CPF', async () => {
        const api: SpendingApi = mockSpendingScript(bankConnectConversation(), {
            connections: [
                connectionView({
                    id: 'conn-exp-new',
                    connectorName: 'Nubank',
                    status: 'expired',
                    statusReason: 'authorization_expired',
                    lastSuccessAt: null,
                    accounts: [],
                    lastRun: null
                })
            ],
            authorizationUrl: 'https://bank.example/oauth/onboarding-retry'
        });
        const user: UserEvent = userEvent.setup();
        await openChat();

        await user.click(await lastEnabled('Conectar banco'));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Conectar banco' });
        await user.click(await within(dialog).findByRole('button', { name: /Nubank/ }));

        expect(within(dialog).queryByText('Renove a conexão com Nubank')).not.toBeInTheDocument();
        await user.type(within(dialog).getByLabelText('CPF'), VALID_CPF_DIGITS);
        await user.click(within(dialog).getByRole('button', { name: 'Continuar para o banco' }));

        await waitFor(() => {
            expect(navigated.urls).toEqual(['https://bank.example/oauth/onboarding-retry']);
        });
        expect(api.started).toEqual([{ connectorId: 612, cpf: VALID_CPF_DIGITS }]);
    });

    it('com a integração desligada, o modal aberto pela conversa mostra orientação sem mandar para a tela de Bancos', async () => {
        mockSpendingScript(bankConnectConversation());
        server.use(
            http.get('*/spending/connections/institutions', () =>
                HttpResponse.json(problemBody('connections.provider_disabled', 503), { status: 503 })
            )
        );
        const user: UserEvent = userEvent.setup();
        await openChat();

        await user.click(await lastEnabled('Conectar banco'));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Conectar banco' });

        expect(await within(dialog).findByText('Conexão automática indisponível nesta instalação')).toBeInTheDocument();
        expect(within(dialog).getByText('Enquanto isso, importe seu extrato em OFX ou CSV.')).toBeInTheDocument();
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
