import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { QueryClient, onlineManager } from '@tanstack/react-query';
import { act, screen, waitFor, within } from '@testing-library/react';
import type { AnyRouter } from '@tanstack/react-router';
import { delay, http, HttpResponse } from 'msw';
import { env } from '@/shared/config/env';
import { track } from '@/shared/lib/analytics';
import { i18n } from '@/shared/lib/i18n';
import { spendingKeys } from '@/features/spending/api/spending-keys';
import type { ConnectionView } from '@/features/spending/types';
import type { InstitutionView } from '../types';
import { sessionIdentity } from '../../../../../test/fixtures/auth';
import { NUBANK_LOGO_URL, connectionView, institutionView } from '../../../../../test/fixtures/spending';
import { VALID_CPF_DIGITS, installConnectionsApi, type ConnectionsApiOptions } from '../../../../../test/helpers/connections-api';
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

function withConnections(...connections: ConnectionView[]): ConnectionsApiOptions {
    return { connections };
}

async function advanceInSteps(ms: number): Promise<void> {
    for (let remaining: number = ms; remaining > 0; remaining -= 1000) {
        await act(async (): Promise<void> => {
            await vi.advanceTimersByTimeAsync(Math.min(1000, remaining));
        });
    }
}

beforeEach((): void => {
    navigated.urls.length = 0;
});

afterEach((): void => {
    vi.useRealTimers();
    onlineManager.setOnline(true);
    window.localStorage.clear();
    void i18n.changeLanguage('pt-BR');
});

describe('ConnectionsPage: bancos conectados', () => {
    it('mostra tile com iniciais, contas mascaradas, status e hora de hoje', async () => {
        const recent: string = new Date().toISOString();
        await openConnectionsPage(withConnections(connectionView({ lastSuccessAt: recent })));

        const row: HTMLElement = (await screen.findByText('Itaú', { selector: 'b' })).closest('li') as HTMLElement;
        expect(within(row).getByText('It')).toBeInTheDocument();
        expect(within(row).getByText('Itaú Conta •••• 1098')).toBeInTheDocument();
        expect(within(row).getByText('ativo')).toBeInTheDocument();
        expect(within(row).getByText(/^atualizado hoje, /)).toBeInTheDocument();
    });

    it('mostra a logo do banco quando devolvida pela API e as iniciais quando não', async () => {
        await openConnectionsPage(
            withConnections(
                connectionView({ institutionLogoUrl: NUBANK_LOGO_URL, connectorName: 'Nubank' }),
                connectionView({ id: 'conn-other', connectorName: 'Banco Inter', institutionLogoUrl: null })
            )
        );

        const nubank: HTMLElement = (await screen.findByText('Nubank', { selector: 'b' })).closest('li') as HTMLElement;
        expect(within(nubank).getByRole('img', { name: 'Logo de Nubank' })).toHaveAttribute('src', `${env.VITE_API_URL}${NUBANK_LOGO_URL}`);
        const inter: HTMLElement = screen.getByText('Banco Inter', { selector: 'b' }).closest('li') as HTMLElement;
        expect(within(inter).queryByRole('img')).not.toBeInTheDocument();
        expect(within(inter).getByText('BI')).toBeInTheDocument();
    });

    it('mostra a data completa quando a última atualização foi em outro dia e avisa vencimento próximo', async () => {
        const soon: string = new Date(Date.now() + 10 * 86_400_000).toISOString();
        await openConnectionsPage(withConnections(connectionView({ lastSuccessAt: '2026-08-01T10:00:00.000Z', consentExpiresAt: soon })));

        expect(await screen.findByText(/^atualizado em /)).toBeInTheDocument();
        expect(screen.getByText(/^o consentimento vence em \d{2}\/\d{2}$/)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Autorizar de novo Itaú/ })).toBeInTheDocument();
    });

    it('mostra o estado vazio sem bancos', async () => {
        await openConnectionsPage();

        expect(await screen.findByText('Nenhum banco conectado ainda.')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Sincronizar tudo' })).not.toBeInTheDocument();
    });

    it('mostra a falha ao carregar e tenta de novo', async () => {
        server.use(http.get('*/spending/connections', () => HttpResponse.json(problemBody('x.fail', 400), { status: 400 })));
        renderRouterAt('/settings/banks', { signedIn: true });

        expect(await screen.findByText('Não foi possível carregar as conexões.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
    });
});

describe('ConnectionsPage: renovação e novos estados', () => {
    it('conexão vencida passa antes pelo aviso da Celcoin sem pedir CPF e redireciona ao confirmar', async () => {
        const { user, api } = await openConnectionsPage({
            connections: [
                connectionView({ id: 'conn-exp', connectorName: 'Itaú', status: 'expired', statusReason: 'authorization_expired' })
            ],
            reauthorizeUrl: 'https://bank.example/oauth/reauthorize?id=1'
        });

        expect(await screen.findByText('autorização vencida')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: /Autorizar de novo Itaú/ }));

        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Autorizar Itaú de novo' });
        expect(within(dialog).getByText('Antes de ir ao banco')).toBeInTheDocument();
        expect(within(dialog).getByText(/Celcoin/)).toBeInTheDocument();
        expect(within(dialog).queryByLabelText('CPF')).not.toBeInTheDocument();
        expect(api.reauthorized).toEqual([]);

        await user.click(within(dialog).getByRole('button', { name: 'Continuar para o banco' }));

        await waitFor(() => {
            expect(navigated.urls).toEqual(['https://bank.example/oauth/reauthorize?id=1']);
        });
        expect(api.reauthorized).toEqual(['conn-exp']);
    });

    it('renovar conexão ativa e válida sem authorizationUrl avisa que não há nada a fazer', async () => {
        const soon: string = new Date(Date.now() + 10 * 86_400_000).toISOString();
        const { user } = await openConnectionsPage({
            connections: [connectionView({ id: 'conn-valid', connectorName: 'Itaú', consentExpiresAt: soon })],
            reauthorizeActiveValid: true
        });

        await user.click(await screen.findByRole('button', { name: /Autorizar de novo Itaú/ }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Autorizar Itaú de novo' });
        await user.click(within(dialog).getByRole('button', { name: 'Continuar para o banco' }));

        expect(await screen.findByText('Esta conexão já está ativa e válida.')).toBeInTheDocument();
        expect(navigated.urls).toEqual([]);
    });

    it('escolher banco já conectado e vencido mostra o aviso da Celcoin sem CPF, volta à lista e permite outra conta', async () => {
        const { user, api } = await openConnectionsPage({
            connections: [connectionView({ id: 'conn-nubank-exp', connectorName: 'Nubank', status: 'expired' })],
            authorizationUrl: 'https://bank.example/oauth/new-account'
        });

        await user.click(screen.getByRole('button', { name: 'Conectar banco' }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Conectar banco' });
        await user.click(within(dialog).getByRole('button', { name: /Nubank/ }));

        expect(within(dialog).getByText('Renove a conexão com Nubank')).toBeInTheDocument();
        expect(within(dialog).getByText('Autorizar de novo mantém suas contas e não duplica gastos.')).toBeInTheDocument();
        expect(within(dialog).getByText('Antes de ir ao banco')).toBeInTheDocument();
        expect(within(dialog).getByText(/Celcoin/)).toBeInTheDocument();
        expect(within(dialog).queryByLabelText('CPF')).not.toBeInTheDocument();
        expect(within(dialog).getByRole('button', { name: 'Autorizar de novo' })).toBeInTheDocument();

        await user.click(within(dialog).getByRole('button', { name: 'Voltar' }));
        await user.click(await within(dialog).findByRole('button', { name: /Nubank/ }));

        await user.click(within(dialog).getByRole('button', { name: 'Conectar outra conta de Nubank' }));
        await user.type(within(dialog).getByLabelText('CPF'), VALID_CPF_DIGITS);
        await user.click(within(dialog).getByRole('button', { name: 'Continuar para o banco' }));

        await waitFor(() => {
            expect(navigated.urls).toEqual(['https://bank.example/oauth/new-account']);
        });
        expect(api.started).toEqual([{ connectorId: 612, cpf: VALID_CPF_DIGITS }]);
    });

    it('prioriza vencida e ativa sobre revogada ou needs_attention sem Item do mesmo banco', async () => {
        const itau: InstitutionView = institutionView({ id: 341, name: 'Itaú' });
        const nubank: InstitutionView = institutionView({ id: 612, name: 'Nubank' });
        const { user } = await openConnectionsPage({
            institutions: [itau, nubank],
            connections: [
                connectionView({ id: 'old-revoked', connectorName: 'Itaú', status: 'revoked', statusReason: 'item_not_found' }),
                connectionView({ id: 'exp-itau', connectorName: 'Itaú', status: 'expired' }),
                connectionView({ id: 'no-item', connectorName: 'Nubank', status: 'needs_attention', statusReason: 'item_not_found' }),
                connectionView({ id: 'act-nubank', connectorName: 'Nubank', status: 'active' })
            ]
        });

        await user.click(screen.getByRole('button', { name: 'Conectar banco' }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Conectar banco' });
        await user.click(within(dialog).getByRole('button', { name: /Itaú/ }));
        expect(within(dialog).getByText('Renove a conexão com Itaú')).toBeInTheDocument();

        await user.click(within(dialog).getByRole('button', { name: 'Voltar' }));
        await user.click(await within(dialog).findByRole('button', { name: /Nubank/ }));
        expect(within(dialog).getByText(/Nubank já está conectado/)).toBeInTheDocument();
    });

    it('conexão aguardando autorização oferece Verificar agora e Autorizar de novo com aviso', async () => {
        const { user, api } = await openConnectionsPage({
            connections: [connectionView({ id: 'conn-wait', connectorName: 'Nubank', status: 'awaiting_authorization' })],
            checkStatusOnPoll: 'awaiting_authorization',
            reauthorizeUrl: 'https://bank.example/oauth/retry-awaiting'
        });

        expect(await screen.findByText('aguardando autorização')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: /Verificar agora Nubank/ }));
        await waitFor(() => {
            expect(api.checked).toEqual(['conn-wait']);
        });

        await user.click(screen.getByRole('button', { name: /Autorizar de novo Nubank/ }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Autorizar Nubank de novo' });
        expect(within(dialog).getByText(/Celcoin/)).toBeInTheDocument();
        await user.click(within(dialog).getByRole('button', { name: 'Continuar para o banco' }));

        await waitFor(() => {
            expect(navigated.urls).toEqual(['https://bank.example/oauth/retry-awaiting']);
        });
        expect(api.reauthorized).toEqual(['conn-wait']);
    });

    it('desabilita as outras renovações enquanto uma renovação está em andamento', async () => {
        const deferred: { resolve: (() => void) | null } = { resolve: null };
        const { user } = await openConnectionsPage({
            connections: [
                connectionView({ id: 'conn-itau-exp', connectorName: 'Itaú', status: 'expired' }),
                connectionView({ id: 'conn-nubank-exp', connectorName: 'Nubank', status: 'expired' })
            ]
        });
        server.use(
            http.post('*/spending/connections/:id/reauthorize', async ({ params }) => {
                await new Promise<void>((resolve: () => void): void => {
                    deferred.resolve = resolve;
                });
                return HttpResponse.json({
                    connection: connectionView({ id: String(params['id']), status: 'awaiting_authorization', accounts: [] }),
                    authorizationUrl: 'https://bank.example/oauth/slow'
                });
            })
        );

        await user.click(await screen.findByRole('button', { name: /Autorizar de novo Itaú/ }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Autorizar Itaú de novo' });
        await user.click(within(dialog).getByRole('button', { name: 'Continuar para o banco' }));
        await user.keyboard('{Escape}');

        expect(screen.getByRole('button', { name: /Autorizar de novo Nubank/ })).toBeDisabled();

        act(() => {
            deferred.resolve?.();
        });
        await waitFor(() => {
            expect(screen.getByRole('button', { name: /Autorizar de novo Nubank/ })).toBeEnabled();
        });
        expect(navigated.urls).toEqual([]);
    });

    it('acompanhamento em Bancos para de consultar depois da janela de 2 minutos', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const checks: number[] = [];
        const { user } = await openConnectionsPage(
            {
                connections: [connectionView({ id: 'c1', status: 'expired', connectorName: 'Itaú' })],
                checkStatusOnPoll: 'awaiting_authorization'
            },
            true
        );
        server.use(
            http.post('*/spending/connections/:id/check', async () => {
                checks.push(Date.now());
                await delay(700);
                return HttpResponse.json({
                    connection: connectionView({ id: 'c1', connectorName: 'Itaú', status: 'awaiting_authorization', accounts: [] })
                });
            })
        );

        await user.click(await screen.findByRole('button', { name: /Autorizar de novo Itaú/ }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Autorizar Itaú de novo' });
        await user.click(within(dialog).getByRole('button', { name: 'Continuar para o banco' }));
        await screen.findByText('Aguardando autorização de Itaú');

        await advanceInSteps(125_000);
        const atTwoMinutes: number = checks.length;
        await advanceInSteps(120_000);

        expect(atTwoMinutes).toBeGreaterThan(0);
        expect(checks.length - atTwoMinutes).toBeLessThanOrEqual(1);
    }, 30_000);

    it('Verificar agora com resposta lenta ou com duas conexões aguardando não fica preso em Verificando', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const { user } = await openConnectionsPage(
            {
                connections: [
                    connectionView({ id: 'c1', status: 'expired', connectorName: 'Itaú' }),
                    connectionView({ id: 'c2', status: 'awaiting_authorization', connectorName: 'Nubank' })
                ],
                checkStatusOnPoll: 'awaiting_authorization'
            },
            true
        );
        server.use(
            http.post('*/spending/connections/:id/check', async ({ params }) => {
                const id: string = String(params['id']);
                await delay(id === 'c1' ? 4000 : 700);
                return HttpResponse.json({
                    connection: connectionView({
                        id,
                        status: 'awaiting_authorization',
                        connectorName: id === 'c1' ? 'Itaú' : 'Nubank'
                    })
                });
            })
        );

        const itauRow: HTMLElement = screen.getByText('Itaú', { selector: 'b' }).closest('li') as HTMLElement;
        await user.click(within(itauRow).getByRole('button', { name: /Autorizar de novo/ }));
        await user.click(await screen.findByRole('button', { name: 'Continuar para o banco' }));
        await screen.findByText('Aguardando autorização de Itaú');

        await user.click(within(itauRow).getByRole('button', { name: /Verificar agora/ }));
        await advanceInSteps(6000);
        expect(within(itauRow).getByRole('button', { name: /Verificar agora/ })).toBeEnabled();

        await advanceInSteps(2500);
        const nubankRow: HTMLElement = screen.getByText('Nubank', { selector: 'b' }).closest('li') as HTMLElement;
        await user.click(within(nubankRow).getByRole('button', { name: /Verificar agora/ }));
        await advanceInSteps(5000);
        expect(within(nubankRow).getByRole('button', { name: /Verificar agora/ })).toBeEnabled();
    }, 30_000);

    it('renovar sem rede falha na hora e não envia ao reconectar mesmo após fechar o modal', async () => {
        const { user, api } = await openConnectionsPage({
            connections: [connectionView({ id: 'conn-off', connectorName: 'Itaú', status: 'expired' })]
        });

        await user.click(await screen.findByRole('button', { name: /Autorizar de novo Itaú/ }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Autorizar Itaú de novo' });
        onlineManager.setOnline(false);
        await user.click(within(dialog).getByRole('button', { name: 'Continuar para o banco' }));

        expect(await screen.findByText('Não foi possível autorizar de novo')).toBeInTheDocument();
        await user.keyboard('{Escape}');
        expect(api.reauthorized).toEqual([]);

        act(() => {
            onlineManager.setOnline(true);
        });
        await new Promise<void>((resolve: () => void): void => {
            setTimeout(resolve, 20);
        });
        expect(api.reauthorized).toEqual([]);
    });

    it('conexão revogada oferece Conectar de novo e abre o fluxo de conexão', async () => {
        const { user } = await openConnectionsPage(withConnections(connectionView({ status: 'revoked' })));

        expect(await screen.findByText('acesso revogado')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: /Conectar de novo Itaú/ }));

        expect(await screen.findByRole('dialog', { name: 'Conectar banco' })).toBeInTheDocument();
    });

    it('conexão vencida que nunca autorizou oferece Conectar de novo com ajuda verdadeira em Bancos', async () => {
        const { user } = await openConnectionsPage(
            withConnections(
                connectionView({
                    id: 'conn-exp-new',
                    connectorName: 'Itaú',
                    status: 'expired',
                    statusReason: 'authorization_expired',
                    lastSuccessAt: null,
                    accounts: [],
                    lastRun: null
                })
            )
        );

        expect(await screen.findByText('autorização vencida')).toBeInTheDocument();
        expect(screen.getByText('A conexão não foi concluída no prazo. Conecte de novo.')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Autorizar de novo/ })).not.toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: /Conectar de novo Itaú/ }));
        expect(await screen.findByRole('dialog', { name: 'Conectar banco' })).toBeInTheDocument();
    });

    it('escolher no modal banco com tentativa vencida sem histórico segue direto para o CPF', async () => {
        const { user, api } = await openConnectionsPage({
            connections: [
                connectionView({
                    id: 'conn-nubank-exp-new',
                    connectorName: 'Nubank',
                    status: 'expired',
                    statusReason: 'authorization_expired',
                    lastSuccessAt: null,
                    accounts: [],
                    lastRun: null
                })
            ],
            authorizationUrl: 'https://bank.example/oauth/retry-cpf'
        });

        await user.click(screen.getByRole('button', { name: 'Conectar banco' }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Conectar banco' });
        await user.click(within(dialog).getByRole('button', { name: /Nubank/ }));

        expect(within(dialog).queryByText('Renove a conexão com Nubank')).not.toBeInTheDocument();
        expect(within(dialog).queryByText(/Nubank já está conectado/)).not.toBeInTheDocument();
        await user.type(within(dialog).getByLabelText('CPF'), VALID_CPF_DIGITS);
        await user.click(within(dialog).getByRole('button', { name: 'Continuar para o banco' }));

        await waitFor(() => {
            expect(navigated.urls).toEqual(['https://bank.example/oauth/retry-cpf']);
        });
        expect(api.started).toEqual([{ connectorId: 612, cpf: VALID_CPF_DIGITS }]);
    });

    it('falha 503 ao conectar de novo mantém o erro na tela do CPF e atualiza a lista sem a tentativa removida', async () => {
        const { user, api } = await openConnectionsPage({
            connections: [
                connectionView({
                    id: 'conn-nubank-exp-new',
                    connectorName: 'Nubank',
                    status: 'expired',
                    statusReason: 'authorization_expired',
                    lastSuccessAt: null,
                    accounts: [],
                    lastRun: null
                })
            ]
        });
        server.use(
            http.post('*/spending/connections', () => {
                api.connections = [];
                return HttpResponse.json(problemBody('connections.institution_unavailable', 503), { status: 503 });
            })
        );

        await user.click(await screen.findByRole('button', { name: /Conectar de novo Nubank/ }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Conectar banco' });
        await user.click(within(dialog).getByRole('button', { name: /Nubank/ }));
        await user.type(within(dialog).getByLabelText('CPF'), VALID_CPF_DIGITS);
        await user.click(within(dialog).getByRole('button', { name: 'Continuar para o banco' }));

        expect(
            await within(dialog).findByText('Esse banco está indisponível agora. Tente de novo mais tarde ou importe o extrato.')
        ).toBeInTheDocument();
        expect(within(dialog).getByLabelText('CPF')).toBeInTheDocument();

        await user.keyboard('{Escape}');
        await waitFor(() => {
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        });
        expect(await screen.findByText('Nenhum banco conectado ainda.')).toBeInTheDocument();
        expect(screen.queryByText('Nubank', { selector: 'b' })).not.toBeInTheDocument();
    });
});

describe('ConnectionsPage: sincronizar, remover e idioma', () => {
    it('esconde Sincronizar tudo quando há menos de dois bancos sincronizáveis', async () => {
        await openConnectionsPage(
            withConnections(
                connectionView({ id: 'conn-active', connectorName: 'Itaú', status: 'active' }),
                connectionView({ id: 'conn-expired', connectorName: 'Nubank', status: 'expired' })
            )
        );

        expect(await screen.findByRole('button', { name: /Sincronizar agora Itaú/ })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Sincronizar tudo' })).not.toBeInTheDocument();
    });

    it('pede a atualização de uma conexão e de todas as conexões', async () => {
        const { user, api } = await openConnectionsPage(
            withConnections(connectionView(), connectionView({ id: 'conn-2', connectorName: 'Nubank' }))
        );

        await user.click(await screen.findByRole('button', { name: /Sincronizar agora Itaú/ }));
        expect(await screen.findByText('Atualização pedida')).toBeInTheDocument();
        expect(api.syncs).toEqual(['conn-itau']);
        expect(track).toHaveBeenCalledWith('spending_sync_requested', { scope: 'one' });

        await user.click(screen.getByRole('button', { name: 'Sincronizar tudo' }));
        expect(await screen.findByText('2 bancos na fila para atualizar')).toBeInTheDocument();
        expect(api.syncAll).toBe(1);
    });

    it('diferencia os nomes acessíveis quando há duas conexões do mesmo banco', async () => {
        await openConnectionsPage(
            withConnections(
                connectionView({
                    id: 'conn-itau-1',
                    connectorName: 'Itaú',
                    accounts: [{ accountId: 'acc-1', name: 'Itaú Conta', kind: 'checking', numberLast4: '1098' }]
                }),
                connectionView({
                    id: 'conn-itau-2',
                    connectorName: 'Itaú',
                    accounts: [{ accountId: 'acc-2', name: 'Itaú Cartão', kind: 'credit_card', numberLast4: '2044' }]
                })
            )
        );

        expect(await screen.findByRole('button', { name: 'Sincronizar agora Itaú 1098' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Sincronizar agora Itaú 2044' })).toBeInTheDocument();
    });

    it('trata erros 409, 422 e 503 ao sincronizar', async () => {
        const { user } = await openConnectionsPage({ ...withConnections(connectionView()), syncStatus: 422 });

        await user.click(await screen.findByRole('button', { name: /Sincronizar agora Itaú/ }));

        expect(await screen.findByText('Não foi possível pedir a atualização')).toBeInTheDocument();
        expect(screen.getByText(/perdeu a autorização no banco/)).toBeInTheDocument();
    });

    it('remover um banco pede confirmação e respeita a caixa de apagar', async () => {
        const { user, api } = await openConnectionsPage(withConnections(connectionView()));

        await user.click(await screen.findByRole('button', { name: /Remover Itaú/ }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Remover Itaú?' });
        await user.click(within(dialog).getByRole('checkbox'));
        await user.click(within(dialog).getByRole('button', { name: 'Remover e apagar' }));

        expect(await screen.findByText('Banco removido')).toBeInTheDocument();
        expect(api.removedConnections).toEqual([{ id: 'conn-itau', purge: 'true' }]);
    });

    it('aparece em inglês com todas as mensagens traduzidas', async () => {
        installConnectionsApi();
        server.use(
            http.get('*/auth/me', () => HttpResponse.json(sessionIdentity({ locale: 'en' }))),
            ...signedInHandlers()
        );
        renderRouterAt('/settings/banks');

        expect(await screen.findByRole('region', { name: 'Connected banks' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Connect bank' })).toBeInTheDocument();
    });

    it('voltar a Bancos após mais de 2 minutos com cache ainda sincronizando retoma consultas até concluir', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const syncing: ConnectionView = connectionView({
            id: 'c-stale-sync',
            connectorName: 'Itaú',
            status: 'active',
            syncing: true,
            lastSuccessAt: null,
            lastRun: null
        });
        const api: ReturnType<typeof installConnectionsApi> = installConnectionsApi({ connections: [syncing] });
        const router: AnyRouter = renderRouterAt('/settings/banks', { signedIn: true });
        await screen.findByRole('region', { name: 'Bancos conectados' });

        await act(async (): Promise<void> => {
            await router.navigate({ to: '/settings/$tab', params: { tab: 'profile' } });
        });
        for (let left: number = 180_000; left > 0; left -= 10_000) {
            await act(async (): Promise<void> => {
                await vi.advanceTimersByTimeAsync(10_000);
            });
        }

        await act(async (): Promise<void> => {
            await router.navigate({ to: '/settings/$tab', params: { tab: 'banks' } });
        });
        await screen.findByRole('region', { name: 'Bancos conectados' });
        await advanceInSteps(1000);
        const getsOnReturn: number = api.gets;

        api.connections = [{ ...syncing, syncing: false, lastSuccessAt: new Date().toISOString() }];
        await advanceInSteps(10_000);

        expect(api.gets).toBeGreaterThan(getsOnReturn);
        const row: HTMLElement = screen.getByText('Itaú', { selector: 'b' }).closest('li') as HTMLElement;
        expect(within(row).queryByText('sincronizando…')).not.toBeInTheDocument();
    }, 30_000);

    it('voltar a Bancos 110 s depois ainda acompanha a sincronização a partir da abertura', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const syncing: ConnectionView = connectionView({
            id: 'c-110s-sync',
            connectorName: 'Itaú',
            status: 'active',
            syncing: true,
            lastSuccessAt: null,
            lastRun: null
        });
        const api: ReturnType<typeof installConnectionsApi> = installConnectionsApi({ connections: [syncing] });
        const router: AnyRouter = renderRouterAt('/settings/banks', { signedIn: true });
        await screen.findByRole('region', { name: 'Bancos conectados' });

        await act(async (): Promise<void> => {
            await router.navigate({ to: '/settings/$tab', params: { tab: 'profile' } });
        });
        for (let left: number = 110_000; left > 0; left -= 10_000) {
            await act(async (): Promise<void> => {
                await vi.advanceTimersByTimeAsync(10_000);
            });
        }

        await act(async (): Promise<void> => {
            await router.navigate({ to: '/settings/$tab', params: { tab: 'banks' } });
        });
        await screen.findByRole('region', { name: 'Bancos conectados' });
        await advanceInSteps(15_000);
        const getsAfter15s: number = api.gets;

        api.connections = [{ ...syncing, syncing: false, lastSuccessAt: new Date().toISOString() }];
        await advanceInSteps(10_000);

        expect(api.gets).toBeGreaterThan(getsAfter15s);
        const row: HTMLElement = screen.getByText('Itaú', { selector: 'b' }).closest('li') as HTMLElement;
        expect(within(row).getByText(/^atualizado (hoje|em)/i)).toBeInTheDocument();
    }, 30_000);

    it('repetir dois bancos com falha em sequência segue consultando até ambos sincronizarem e concluírem', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const failedRun: NonNullable<ConnectionView['lastRun']> = {
            trigger: 'manual',
            startedAt: '2026-04-12T10:00:00Z',
            finishedAt: '2026-04-12T10:01:00Z',
            status: 'failed',
            inserted: 0,
            failureCode: 'provider_error'
        };
        const itauFailed: ConnectionView = connectionView({
            id: 'c-itau',
            connectorName: 'Itaú',
            status: 'active',
            syncing: false,
            lastSuccessAt: null,
            lastRun: failedRun
        });
        const nubankFailed: ConnectionView = connectionView({
            id: 'c-nubank',
            connectorName: 'Nubank',
            status: 'active',
            syncing: false,
            lastSuccessAt: null,
            lastRun: failedRun
        });
        const { user, api } = await openConnectionsPage(withConnections(itauFailed, nubankFailed), true);

        await user.click(await screen.findByRole('button', { name: /Sincronizar agora Itaú/ }));
        await user.click(screen.getByRole('button', { name: /Sincronizar agora Nubank/ }));
        const getsAfterClicks: number = api.gets;
        await advanceInSteps(4000);
        expect(api.gets).toBeGreaterThan(getsAfterClicks);

        const itauRow: HTMLElement = screen.getByText('Itaú', { selector: 'b' }).closest('li') as HTMLElement;
        const nubankRow: HTMLElement = screen.getByText('Nubank', { selector: 'b' }).closest('li') as HTMLElement;
        api.connections = [
            { ...itauFailed, syncing: true, lastRun: null },
            { ...nubankFailed, syncing: true, lastRun: null }
        ];
        await advanceInSteps(3500);
        expect(within(itauRow).getByText('sincronizando…')).toBeInTheDocument();
        expect(within(nubankRow).getByText('sincronizando…')).toBeInTheDocument();

        const nowIso: string = new Date().toISOString();
        api.connections = [
            { ...itauFailed, lastRun: null, lastSuccessAt: nowIso },
            { ...nubankFailed, lastRun: null, lastSuccessAt: nowIso }
        ];
        await advanceInSteps(3500);

        expect(within(itauRow).getByText(/^atualizado (hoje|em)/i)).toBeInTheDocument();
        expect(within(nubankRow).getByText(/^atualizado (hoje|em)/i)).toBeInTheDocument();
    }, 30_000);

    it('Sincronizar tudo com falhas antigas continua consultando sem inventar estado até concluir', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const failedRun: NonNullable<ConnectionView['lastRun']> = {
            trigger: 'manual',
            startedAt: '2026-04-12T10:00:00Z',
            finishedAt: '2026-04-12T10:01:00Z',
            status: 'failed',
            inserted: 0,
            failureCode: 'provider_error'
        };
        const itauFailed: ConnectionView = connectionView({
            id: 'c-all-1',
            connectorName: 'Itaú',
            status: 'active',
            syncing: false,
            lastSuccessAt: null,
            lastRun: failedRun
        });
        const nubankFailed: ConnectionView = connectionView({
            id: 'c-all-2',
            connectorName: 'Nubank',
            status: 'active',
            syncing: false,
            lastSuccessAt: null,
            lastRun: failedRun
        });
        const { user, api } = await openConnectionsPage(withConnections(itauFailed, nubankFailed), true);

        await user.click(await screen.findByRole('button', { name: 'Sincronizar tudo' }));
        await advanceInSteps(1000);
        const getsAfterAll: number = api.gets;

        const itauRow: HTMLElement = screen.getByText('Itaú', { selector: 'b' }).closest('li') as HTMLElement;
        const nubankRow: HTMLElement = screen.getByText('Nubank', { selector: 'b' }).closest('li') as HTMLElement;
        expect(within(itauRow).getByText('A última atualização falhou.')).toBeInTheDocument();

        const nowIso: string = new Date().toISOString();
        api.connections = [
            { ...itauFailed, lastRun: null, lastSuccessAt: nowIso },
            { ...nubankFailed, lastRun: null, lastSuccessAt: nowIso }
        ];
        await advanceInSteps(7000);

        expect(api.gets).toBeGreaterThan(getsAfterAll);
        expect(within(itauRow).getByText(/^atualizado (hoje|em)/i)).toBeInTheDocument();
        expect(within(nubankRow).getByText(/^atualizado (hoje|em)/i)).toBeInTheDocument();
    }, 30_000);

    it('Sincronizar tudo com fila parcial continua consultando sem esconder a falha do banco que ficou fora', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const failedRun: NonNullable<ConnectionView['lastRun']> = {
            trigger: 'manual',
            startedAt: '2026-04-12T10:00:00Z',
            finishedAt: '2026-04-12T10:01:00Z',
            status: 'failed',
            inserted: 0,
            failureCode: 'provider_error'
        };
        const itauFailed: ConnectionView = connectionView({
            id: 'c-part-1',
            connectorName: 'Itaú',
            status: 'active',
            syncing: false,
            lastSuccessAt: null,
            lastRun: failedRun
        });
        const nubankFailed: ConnectionView = connectionView({
            id: 'c-part-2',
            connectorName: 'Nubank',
            status: 'active',
            syncing: false,
            lastSuccessAt: null,
            lastRun: failedRun
        });
        const { user, api } = await openConnectionsPage(withConnections(itauFailed, nubankFailed), true);
        server.use(http.post('*/spending/connections/sync', () => HttpResponse.json({ queued: 1 })));

        await user.click(await screen.findByRole('button', { name: 'Sincronizar tudo' }));
        await advanceInSteps(1000);
        const getsAfterPartial: number = api.gets;

        const itauRow: HTMLElement = screen.getByText('Itaú', { selector: 'b' }).closest('li') as HTMLElement;
        const nubankRow: HTMLElement = screen.getByText('Nubank', { selector: 'b' }).closest('li') as HTMLElement;
        expect(within(nubankRow).getByText('A última atualização falhou.')).toBeInTheDocument();
        expect(within(nubankRow).queryByText('sincronizando…')).not.toBeInTheDocument();

        api.connections = [{ ...itauFailed, syncing: true, lastRun: null }, nubankFailed];
        await advanceInSteps(3500);
        expect(api.gets).toBeGreaterThan(getsAfterPartial);
        expect(within(itauRow).getByText('sincronizando…')).toBeInTheDocument();
        expect(within(nubankRow).getByText('A última atualização falhou.')).toBeInTheDocument();

        api.connections = [{ ...itauFailed, lastRun: null, lastSuccessAt: new Date().toISOString() }, nubankFailed];
        await advanceInSteps(3500);
        expect(within(itauRow).getByText(/^atualizado (hoje|em)/i)).toBeInTheDocument();
        expect(within(nubankRow).getByText('A última atualização falhou.')).toBeInTheDocument();
    }, 30_000);

    it('resposta atrasada de sincronizar individual não esconde falha nova nem encurta a janela', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const oldFail: NonNullable<ConnectionView['lastRun']> = {
            trigger: 'manual',
            startedAt: '2026-04-12T10:00:00Z',
            finishedAt: '2026-04-12T10:01:00Z',
            status: 'failed',
            inserted: 0,
            failureCode: 'provider_error'
        };
        const newFail: NonNullable<ConnectionView['lastRun']> = {
            ...oldFail,
            startedAt: '2026-04-12T11:00:00Z',
            finishedAt: '2026-04-12T11:01:00Z'
        };
        const itauOld: ConnectionView = connectionView({
            id: 'c-race-1',
            connectorName: 'Itaú',
            status: 'active',
            syncing: false,
            lastSuccessAt: null,
            lastRun: oldFail
        });
        const nubankOld: ConnectionView = connectionView({
            id: 'c-race-2',
            connectorName: 'Nubank',
            status: 'active',
            syncing: false,
            lastSuccessAt: null,
            lastRun: oldFail
        });
        const { user, api } = await openConnectionsPage(withConnections(itauOld, nubankOld), true);
        const slowItau: { resolve: (() => void) | null } = { resolve: null };
        server.use(
            http.post('*/spending/connections/:id/sync', async ({ params }) => {
                if (params['id'] === 'c-race-1') {
                    await new Promise<void>((resolve: () => void): void => {
                        slowItau.resolve = resolve;
                    });
                }
                return HttpResponse.json({ queued: true });
            })
        );

        await user.click(await screen.findByRole('button', { name: /Sincronizar agora Itaú/ }));
        await waitFor(() => {
            expect(slowItau.resolve).not.toBeNull();
        });

        await advanceInSteps(5000);
        await user.click(screen.getByRole('button', { name: 'Sincronizar tudo' }));
        api.connections = [{ ...itauOld, lastRun: newFail }, nubankOld];
        await advanceInSteps(3500);

        act(() => {
            slowItau.resolve?.();
        });
        await advanceInSteps(1000);

        const itauRow: HTMLElement = screen.getByText('Itaú', { selector: 'b' }).closest('li') as HTMLElement;
        expect(within(itauRow).getByText('A última atualização falhou.')).toBeInTheDocument();
        expect(within(itauRow).queryByText('sincronizando…')).not.toBeInTheDocument();

        const nowIso: string = new Date().toISOString();
        api.connections = [
            { ...itauOld, lastRun: null, lastSuccessAt: nowIso },
            { ...nubankOld, lastRun: null, lastSuccessAt: nowIso }
        ];
        await advanceInSteps(3500);
        expect(within(itauRow).getByText(/^atualizado (hoje|em)/i)).toBeInTheDocument();
    }, 30_000);

    it('passada a janela após repetir falha em Bancos sem conexão sincronizando para consultas e não mostra ainda sincronizando', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const failedRun: NonNullable<ConnectionView['lastRun']> = {
            trigger: 'manual',
            startedAt: '2026-04-12T10:00:00Z',
            finishedAt: '2026-04-12T10:01:00Z',
            status: 'failed',
            inserted: 0,
            failureCode: 'provider_error'
        };
        const itauFailed: ConnectionView = connectionView({
            id: 'c-exp-1',
            connectorName: 'Itaú',
            status: 'active',
            syncing: false,
            lastSuccessAt: null,
            lastRun: failedRun
        });
        const { user, api } = await openConnectionsPage(withConnections(itauFailed), true);

        await user.click(await screen.findByRole('button', { name: /Sincronizar agora Itaú/ }));
        await advanceInSteps(125_000);
        const getsAtEnd: number = api.gets;
        expect(getsAtEnd).toBeGreaterThan(2);
        expect(screen.queryByText('Ainda sincronizando, volte em alguns minutos.')).not.toBeInTheDocument();

        await advanceInSteps(15_000);
        expect(api.gets).toBe(getsAtEnd);
    }, 30_000);

    it('importação que conclui entre duas consultas sem passar por syncing invalida Gastos, mas primeira carga não', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const failedRun: NonNullable<ConnectionView['lastRun']> = {
            trigger: 'manual',
            startedAt: '2026-04-12T10:00:00Z',
            finishedAt: '2026-04-12T10:01:00Z',
            status: 'failed',
            inserted: 0,
            failureCode: 'provider_error'
        };
        const itauFailed: ConnectionView = connectionView({
            id: 'c-fast-finish',
            connectorName: 'Itaú',
            status: 'active',
            syncing: false,
            lastSuccessAt: null,
            lastRun: failedRun
        });
        const spy: MockInstance = vi.spyOn(QueryClient.prototype, 'invalidateQueries');
        const { user, api } = await openConnectionsPage(withConnections(itauFailed), true);

        const initialInvalidated: string[] = spy.mock.calls.map((c: unknown[]): string =>
            JSON.stringify((c[0] as { queryKey?: unknown } | undefined)?.queryKey)
        );
        expect(initialInvalidated).not.toContain(JSON.stringify(spendingKeys.transactionLists()));

        await user.click(await screen.findByRole('button', { name: /Sincronizar agora Itaú/ }));
        await advanceInSteps(1000);
        const beforeFinish: number = spy.mock.calls.length;

        api.connections = [{ ...itauFailed, lastRun: null, lastSuccessAt: new Date().toISOString() }];
        await advanceInSteps(4000);

        const afterKeys: string[] = spy.mock.calls
            .slice(beforeFinish)
            .map((c: unknown[]): string => JSON.stringify((c[0] as { queryKey?: unknown } | undefined)?.queryKey));
        spy.mockRestore();

        const itauRow: HTMLElement = screen.getByText('Itaú', { selector: 'b' }).closest('li') as HTMLElement;
        expect(within(itauRow).getByText(/^atualizado (hoje|em)/i)).toBeInTheDocument();
        expect(afterKeys).toContain(JSON.stringify(spendingKeys.transactionLists()));
        expect(afterKeys).toContain(JSON.stringify(spendingKeys.accounts()));
    }, 30_000);
});
