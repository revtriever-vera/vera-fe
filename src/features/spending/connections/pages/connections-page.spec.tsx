import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { onlineManager } from '@tanstack/react-query';
import type { UserEvent } from '@testing-library/user-event';
import { act, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { track } from '@/shared/lib/analytics';
import { i18n } from '@/shared/lib/i18n';
import type { ConnectionView } from '@/features/spending/types';
import { sessionIdentity } from '../../../../../test/fixtures/auth';
import { connectionView } from '../../../../../test/fixtures/spending';
import { VALID_CPF, VALID_CPF_DIGITS, installConnectionsApi } from '../../../../../test/helpers/connections-api';
import { openConnectionsPage } from '../../../../../test/helpers/open-connections';
import { problemBody } from '../../../../../test/helpers/rules-api';
import { signedInHandlers } from '../../../../../test/msw/handlers/auth.handlers';
import { server } from '../../../../../test/msw/server';
import { renderRouterAt } from '../../../../../test/router';

const navigated: { readonly urls: string[] } = vi.hoisted(() => ({ urls: [] as string[] }));

vi.mock('../lib/external-navigation', async (): Promise<typeof import('../lib/external-navigation')> => {
    const actual: typeof import('../lib/external-navigation') = await vi.importActual('../lib/external-navigation');
    return {
        ...actual,
        navigateToExternalUrl: (url: string): void => {
            navigated.urls.push(url);
        }
    };
});

beforeEach((): void => {
    navigated.urls.length = 0;
});

afterEach((): void => {
    vi.useRealTimers();
    onlineManager.setOnline(true);
    void i18n.changeLanguage('pt-BR');
    window.localStorage.clear();
    window.sessionStorage.clear();
});

async function openConnectModal(): Promise<{
    readonly user: Awaited<ReturnType<typeof openConnectionsPage>>['user'];
    readonly api: Awaited<ReturnType<typeof openConnectionsPage>>['api'];
    readonly dialog: HTMLElement;
}> {
    const opened: Awaited<ReturnType<typeof openConnectionsPage>> = await openConnectionsPage();
    await opened.user.click(screen.getByRole('button', { name: 'Conectar banco' }));
    const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Conectar banco' });
    return { ...opened, dialog };
}

async function startNubankWithoutRedirect(user: UserEvent): Promise<void> {
    await user.click(screen.getByRole('button', { name: 'Conectar banco' }));
    const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Conectar banco' });
    await user.click(within(dialog).getByRole('button', { name: /Nubank/ }));
    await user.type(within(dialog).getByLabelText('CPF'), VALID_CPF_DIGITS);
    await user.click(within(dialog).getByRole('button', { name: 'Continuar para o banco' }));
    await screen.findByText('Aguardando autorização de Nubank');
}

async function confirmRemoveBank(user: UserEvent, bank: string): Promise<void> {
    await user.click(await screen.findByRole('button', { name: new RegExp(`Remover ${bank}`) }));
    const dialog: HTMLElement = await screen.findByRole('dialog', { name: `Remover ${bank}?` });
    await user.click(within(dialog).getByRole('button', { name: 'Remover' }));
    await screen.findByText('Banco removido');
}

describe('ConnectionsPage: conectar banco', () => {
    it('busca banco sem acento, mostra aviso de só leitura e Celcoin e redireciona em https na mesma aba', async () => {
        const { user, api } = await openConnectionsPage({
            authorizationUrl: 'https://bank.example/oauth/authorize?state=abc'
        });

        await user.click(screen.getByRole('button', { name: 'Conectar banco' }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Conectar banco' });
        expect(within(dialog).getByRole('button', { name: /Banco Offline/ })).toBeDisabled();

        await user.type(within(dialog).getByRole('searchbox', { name: 'Buscar banco pelo nome' }), 'itau');
        await user.click(within(dialog).getByRole('button', { name: /Itaú/ }));

        expect(within(dialog).getByText(/Acesso só de leitura/)).toBeInTheDocument();
        expect(within(dialog).getByText(/Celcoin/)).toBeInTheDocument();
        expect(within(dialog).getByText(/nesta mesma aba/)).toBeInTheDocument();
        expect(within(dialog).getByText(/Itaú está com instabilidade/)).toBeInTheDocument();

        await user.type(within(dialog).getByLabelText('CPF'), VALID_CPF_DIGITS);
        expect(within(dialog).getByLabelText('CPF')).toHaveValue(VALID_CPF);
        await user.click(within(dialog).getByRole('button', { name: 'Continuar para o banco' }));

        await waitFor(() => {
            expect(navigated.urls).toEqual(['https://bank.example/oauth/authorize?state=abc']);
        });
        expect(api.started).toEqual([{ connectorId: 341, cpf: VALID_CPF_DIGITS }]);
    });

    it('ignora authorizationUrl fora de https e segue direto para o andamento', async () => {
        const { user } = await openConnectionsPage({ authorizationUrl: 'http://insecure.example/oauth' });

        await user.click(screen.getByRole('button', { name: 'Conectar banco' }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Conectar banco' });
        await user.click(within(dialog).getByRole('button', { name: /Nubank/ }));
        await user.type(within(dialog).getByLabelText('CPF'), VALID_CPF_DIGITS);
        await user.click(within(dialog).getByRole('button', { name: 'Continuar para o banco' }));

        expect(await screen.findByText('Aguardando autorização de Nubank')).toBeInTheDocument();
        expect(navigated.urls).toEqual([]);
    });

    it('sem authorizationUrl segue para o andamento até as contas e o cartão chegarem na lista', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const { user } = await openConnectionsPage({ authorizationUrl: null, settleOnGet: 3 }, true);

        await user.click(screen.getByRole('button', { name: 'Conectar banco' }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Conectar banco' });
        await user.click(within(dialog).getByRole('button', { name: /Nubank/ }));
        await user.type(within(dialog).getByLabelText('CPF'), VALID_CPF_DIGITS);
        await user.click(within(dialog).getByRole('button', { name: 'Continuar para o banco' }));

        expect(await screen.findByText('Aguardando autorização de Nubank')).toBeInTheDocument();
        await vi.advanceTimersByTimeAsync(9000);

        expect(await screen.findByText('Nubank Cartão •••• 4321')).toBeInTheDocument();
        expect(screen.getByText('Nubank Conta •••• 8765')).toBeInTheDocument();
        expect(screen.getByText('Nubank conectado')).toBeInTheDocument();
    });

    it('não anuncia pronto no banner quando a conexão ativa ainda não concluiu a primeira importação e trata falha', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const { user, api } = await openConnectionsPage({ authorizationUrl: null }, true);
        server.use(
            http.post('*/spending/connections/:id/check', ({ params }) => {
                const next: ConnectionView = connectionView({
                    id: String(params['id']),
                    connectorName: 'Nubank',
                    status: 'active',
                    syncing: false,
                    lastSuccessAt: null,
                    accounts: [],
                    lastRun: null
                });
                api.connections = [next];
                return HttpResponse.json({ connection: next });
            })
        );

        await user.click(screen.getByRole('button', { name: 'Conectar banco' }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Conectar banco' });
        await user.click(within(dialog).getByRole('button', { name: /Nubank/ }));
        await user.type(within(dialog).getByLabelText('CPF'), VALID_CPF_DIGITS);
        await user.click(within(dialog).getByRole('button', { name: 'Continuar para o banco' }));

        await screen.findByText('Aguardando autorização de Nubank');
        await act(async (): Promise<void> => {
            await vi.advanceTimersByTimeAsync(3500);
        });

        expect(await screen.findByText('Trazendo contas e gastos de Nubank')).toBeInTheDocument();
        expect(screen.queryByText('Nubank conectado')).not.toBeInTheDocument();

        api.connections = [
            connectionView({
                id: 'conn-612',
                connectorName: 'Nubank',
                status: 'active',
                syncing: false,
                lastSuccessAt: null,
                accounts: [],
                lastRun: {
                    trigger: 'initial',
                    status: 'failed',
                    startedAt: '2026-10-01T12:00:00.000Z',
                    finishedAt: '2026-10-01T12:01:00.000Z',
                    inserted: 0,
                    failureCode: 'provider_error'
                }
            })
        ];
        await act(async (): Promise<void> => {
            await vi.advanceTimersByTimeAsync(3500);
        });

        expect(await screen.findByText('Não foi possível trazer os gastos de Nubank')).toBeInTheDocument();
        expect(screen.queryByText('Nubank conectado')).not.toBeInTheDocument();
    });

    it('fechar o modal durante o envio descarta o redirecionamento mas mostra a conexão criada na lista', async () => {
        const deferred: { resolve: (() => void) | null } = { resolve: null };
        const { user, api } = await openConnectionsPage();
        server.use(
            http.post('*/spending/connections', async () => {
                const created: ConnectionView = connectionView({
                    id: 'conn-612',
                    connectorName: 'Nubank',
                    status: 'awaiting_authorization',
                    lastSuccessAt: null,
                    accounts: [],
                    lastRun: null
                });
                await new Promise<void>((resolve: () => void): void => {
                    deferred.resolve = resolve;
                });
                api.connections = [created];
                return HttpResponse.json({ connection: created, authorizationUrl: 'https://bank.example/oauth/late' }, { status: 201 });
            })
        );

        await user.click(screen.getByRole('button', { name: 'Conectar banco' }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Conectar banco' });
        await user.click(within(dialog).getByRole('button', { name: /Nubank/ }));
        await user.type(within(dialog).getByLabelText('CPF'), VALID_CPF_DIGITS);
        await user.click(within(dialog).getByRole('button', { name: 'Continuar para o banco' }));

        await user.keyboard('{Escape}');
        await waitFor(() => {
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        });

        act(() => {
            deferred.resolve?.();
        });

        expect(await screen.findByText('Nubank', { selector: 'b' })).toBeInTheDocument();
        expect(navigated.urls).toEqual([]);
    });

    it('não grava CPF na URL, no storage, em analytics nem no DOM ao sair', async () => {
        const { user, dialog } = await openConnectModal();

        await user.click(within(dialog).getByRole('button', { name: /Nubank/ }));
        await user.type(within(dialog).getByLabelText('CPF'), VALID_CPF_DIGITS);
        await user.click(within(dialog).getByRole('button', { name: 'Continuar para o banco' }));
        await screen.findByText('Aguardando autorização de Nubank');

        const stored: string = JSON.stringify(Object.entries(window.localStorage)) + JSON.stringify(Object.entries(window.sessionStorage));
        expect(window.location.href).not.toContain(VALID_CPF_DIGITS);
        expect(window.location.href).not.toContain(VALID_CPF);
        expect(stored).not.toContain(VALID_CPF_DIGITS);
        expect(stored).not.toContain(VALID_CPF);
        expect(JSON.stringify(vi.mocked(track).mock.calls)).not.toContain(VALID_CPF_DIGITS);
        expect(JSON.stringify(vi.mocked(track).mock.calls)).not.toContain(VALID_CPF);
        expect(document.body.innerHTML).not.toContain(VALID_CPF_DIGITS);
        expect(document.body.innerHTML).not.toContain(VALID_CPF);
    });

    it('sem rede falha na hora com mensagem e não reenvia o CPF quando volta a ficar online', async () => {
        const { user, api, dialog } = await openConnectModal();

        await user.click(within(dialog).getByRole('button', { name: /Nubank/ }));
        await user.type(within(dialog).getByLabelText('CPF'), VALID_CPF_DIGITS);
        onlineManager.setOnline(false);
        await user.click(within(dialog).getByRole('button', { name: 'Continuar para o banco' }));

        expect(await within(dialog).findByRole('alert')).toBeInTheDocument();
        expect(api.started).toEqual([]);

        act(() => {
            onlineManager.setOnline(true);
        });
        await new Promise<void>((resolve: () => void): void => {
            setTimeout(resolve, 20);
        });
        expect(api.started).toEqual([]);
    });

    it('move o foco para a busca, o CPF e o título ao trocar de passo no modal', async () => {
        const { user } = await openConnectionsPage({
            connections: [connectionView({ id: 'conn-itau-exp', connectorName: 'Itaú', status: 'expired' })]
        });

        await user.click(screen.getByRole('button', { name: 'Conectar banco' }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Conectar banco' });
        const search: HTMLElement = await within(dialog).findByRole('searchbox', { name: 'Buscar banco pelo nome' });
        await waitFor(() => {
            expect(search).toHaveFocus();
        });
        expect(search.parentElement).toHaveClass('[&_input]:text-base', 'sm:[&_input]:text-sm');

        const list: HTMLElement = within(dialog).getByRole('list', { name: 'Bancos disponíveis' });
        expect(list).toHaveClass('flex-1', 'min-h-0', 'overflow-y-auto', 'overscroll-contain');
        expect(list).not.toHaveClass('max-h-72');

        await user.click(within(dialog).getByRole('button', { name: /Itaú/ }));
        await waitFor(() => {
            expect(within(dialog).getByRole('heading', { level: 3, name: 'Itaú' })).toHaveFocus();
        });

        await user.click(within(dialog).getByRole('button', { name: 'Voltar' }));
        await user.click(await within(dialog).findByRole('button', { name: /Nubank/ }));
        await waitFor(() => {
            expect(within(dialog).getByLabelText('CPF')).toHaveFocus();
        });
    });

    it('permite limpar busca sem resultados e navegar por teclado', async () => {
        const { user, dialog } = await openConnectModal();
        const search: HTMLElement = await within(dialog).findByRole('searchbox', { name: 'Buscar banco pelo nome' });

        await user.type(search, 'Inexistente');
        expect(within(dialog).getByText('Nenhum banco encontrado para “Inexistente”.')).toBeInTheDocument();

        const clearButtons: HTMLElement[] = within(dialog).getAllByRole('button', { name: 'Limpar busca' });
        await user.click(clearButtons.at(-1) as HTMLElement);
        expect(await within(dialog).findByRole('button', { name: /Nubank/ })).toBeInTheDocument();

        await user.keyboard('{Escape}');
        await waitFor(() => {
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        });
    });

    it('remover a conexão acompanhada encerra o aviso e para as consultas', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const { user, api } = await openConnectionsPage({ authorizationUrl: null, checkStatusOnPoll: 'awaiting_authorization' }, true);

        await startNubankWithoutRedirect(user);
        await confirmRemoveBank(user, 'Nubank');

        expect(screen.queryByText('Aguardando autorização de Nubank')).not.toBeInTheDocument();
        const checksAfterRemove: number = api.checked.length;
        await act(async (): Promise<void> => {
            await vi.advanceTimersByTimeAsync(7000);
        });
        expect(api.checked).toHaveLength(checksAfterRemove);
    });

    it('fechar o diálogo antes da resposta da remoção ainda encerra o aviso e para as consultas', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const deferred: { resolve: (() => void) | null } = { resolve: null };
        const { user, api } = await openConnectionsPage({ authorizationUrl: null, checkStatusOnPoll: 'awaiting_authorization' }, true);
        server.use(
            http.delete('*/spending/connections/:id', async ({ params }) => {
                await new Promise<void>((resolve: () => void): void => {
                    deferred.resolve = resolve;
                });
                api.connections = api.connections.filter((connection: ConnectionView): boolean => connection.id !== params['id']);
                return new HttpResponse(null, { status: 204 });
            })
        );

        await startNubankWithoutRedirect(user);
        await user.click(await screen.findByRole('button', { name: /Remover Nubank/ }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Remover Nubank?' });
        await user.click(within(dialog).getByRole('button', { name: 'Remover' }));
        await waitFor(() => {
            expect(deferred.resolve).not.toBeNull();
        });

        await user.keyboard('{Escape}');
        await waitFor(() => {
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        });

        act(() => {
            deferred.resolve?.();
        });

        await screen.findByText('Nenhum banco conectado ainda.');
        expect(screen.queryByText(/Aguardando autorização/)).not.toBeInTheDocument();
        const checksAfterRemove: number = api.checked.length;
        await act(async (): Promise<void> => {
            await vi.advanceTimersByTimeAsync(7000);
        });
        expect(api.checked).toHaveLength(checksAfterRemove);
    });

    it('remover outra conexão mantém o acompanhamento e as consultas da conexão aguardando autorização', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const { user, api } = await openConnectionsPage(
            {
                connections: [connectionView({ id: 'conn-itau', connectorName: 'Itaú', status: 'active' })],
                authorizationUrl: null,
                checkStatusOnPoll: 'awaiting_authorization'
            },
            true
        );

        await startNubankWithoutRedirect(user);
        await confirmRemoveBank(user, 'Itaú');

        expect(screen.getByText('Aguardando autorização de Nubank')).toBeInTheDocument();
        const checksBefore: number = api.checked.length;
        await act(async (): Promise<void> => {
            await vi.advanceTimersByTimeAsync(4000);
        });
        expect(api.checked.length).toBeGreaterThan(checksBefore);
        expect(api.checked.at(-1)).toBe('conn-612');
    });
});

describe('ConnectionsPage: erros e conflitos ao conectar', () => {
    it('valida CPF antes de enviar e mostra erro no campo', async () => {
        const { user, api, dialog } = await openConnectModal();

        await user.click(within(dialog).getByRole('button', { name: /Nubank/ }));
        await user.type(within(dialog).getByLabelText('CPF'), '11111111111');
        await user.click(within(dialog).getByRole('button', { name: 'Continuar para o banco' }));

        expect(await within(dialog).findByText('Esse CPF não é válido. Confira os 11 dígitos.')).toBeInTheDocument();
        expect(within(dialog).getByLabelText('CPF')).toHaveAttribute('aria-invalid', 'true');
        expect(api.started).toEqual([]);
    });

    it.each([
        ['connections.institution_unavailable', 503, 'Esse banco está indisponível agora. Tente de novo mais tarde ou importe o extrato.'],
        ['core.too_many_attempts', 429, 'Muitas tentativas seguidas. Espere um pouco e tente de novo.'],
        ['connections.provider_disabled', 503, 'Conexão automática indisponível nesta instalação']
    ])('mostra mensagem própria para %s (%i)', async (code: string, status: number, message: string) => {
        const { user, dialog } = await openConnectModal();
        server.use(http.post('*/spending/connections', () => HttpResponse.json(problemBody(code, status), { status })));

        await user.click(within(dialog).getByRole('button', { name: /Nubank/ }));
        await user.type(within(dialog).getByLabelText('CPF'), VALID_CPF_DIGITS);
        await user.click(within(dialog).getByRole('button', { name: 'Continuar para o banco' }));

        expect(await within(dialog).findByText(message)).toBeInTheDocument();
    });

    it('mostra erro próprio quando a função está desligada ao abrir a lista de bancos', async () => {
        const { user } = await openConnectionsPage();
        server.use(
            http.get('*/spending/connections/institutions', () =>
                HttpResponse.json(problemBody('connections.provider_disabled', 503), { status: 503 })
            )
        );

        await user.click(screen.getByRole('button', { name: 'Conectar banco' }));

        expect(await screen.findByText('Conexão automática indisponível nesta instalação')).toBeInTheDocument();
        expect(screen.getByText('Enquanto isso, importe seu extrato em OFX ou CSV.')).toBeInTheDocument();
    });

    it('409 atualiza a lista e leva a pessoa para a conexão existente sem abrir nova tentativa', async () => {
        const existing: ConnectionView = connectionView({
            id: 'conn-existing-nubank',
            connectorName: 'Nubank',
            status: 'awaiting_authorization'
        });
        const { user, api } = await openConnectionsPage();
        server.use(
            http.post('*/spending/connections', () => {
                api.connections = [existing];
                return HttpResponse.json(problemBody('connections.creation_in_progress', 409), { status: 409 });
            })
        );

        await user.click(screen.getByRole('button', { name: 'Conectar banco' }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Conectar banco' });
        await user.click(within(dialog).getByRole('button', { name: /Nubank/ }));
        await user.type(within(dialog).getByLabelText('CPF'), VALID_CPF_DIGITS);
        await user.click(within(dialog).getByRole('button', { name: 'Continuar para o banco' }));

        await waitFor(() => {
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        });
        expect(await screen.findByText('Já existe uma conexão em andamento ou concluída para Nubank.')).toBeInTheDocument();
        expect(await screen.findByText('aguardando autorização')).toBeInTheDocument();
    });

    it('usuário somente leitura não vê o botão de conectar banco nem importar extrato', async () => {
        installConnectionsApi();
        server.use(
            http.get('*/auth/me', () => HttpResponse.json(sessionIdentity({ role: 'viewer' }))),
            ...signedInHandlers()
        );
        renderRouterAt('/settings/banks');

        expect(await screen.findByRole('region', { name: 'Bancos conectados' })).toBeInTheDocument();
        expect(screen.getByText('Peça a quem edita a conta para conectar um banco.')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Conectar banco' })).not.toBeInTheDocument();
        expect(screen.queryByRole('heading', { name: 'Importar extrato' })).not.toBeInTheDocument();
    });
});
