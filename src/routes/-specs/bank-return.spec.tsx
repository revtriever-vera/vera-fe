import { StrictMode, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { QueryClient, QueryClientProvider, useQuery, type UseQueryResult } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { createMemoryHistory, createRouter, RouterProvider, type AnyRouter } from '@tanstack/react-router';
import { delay, http, HttpResponse } from 'msw';
import { LocaleSync } from '@/app/providers/locale-sync';
import { SessionProvider } from '@/app/providers/session-provider';
import { ToastProvider } from '@/app/providers/toast-provider';
import { spendingKeys } from '@/features/spending/api/spending-keys';
import { markSyncRequested } from '@/features/spending/connections/lib/sync-polling';
import type { ConnectionView } from '@/features/spending/types';
import { routeTree } from '@/routeTree.gen';
import { sessionIdentity } from '../../../test/fixtures/auth';
import { connectionView, notConfiguredCredentials } from '../../../test/fixtures/spending';
import { problemBody } from '../../../test/helpers/rules-api';
import { signedInHandlers } from '../../../test/msw/handlers/auth.handlers';
import { server } from '../../../test/msw/server';
import { registerRenderedClient } from '../../../test/rendered-clients';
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

async function advanceInSteps(ms: number): Promise<void> {
    for (let remaining: number = ms; remaining > 0; remaining -= 500) {
        await act(async (): Promise<void> => {
            await vi.advanceTimersByTimeAsync(Math.min(500, remaining));
        });
    }
}

beforeEach((): void => {
    navigated.urls.length = 0;
});

afterEach((): void => {
    vi.useRealTimers();
});

describe('rota /bank-return', () => {
    it('lê o estado real por POST /spending/connections/:id/check e mostra sucesso com as contas', async () => {
        const calls: string[] = [];
        const starts: number[] = [];
        server.use(
            http.post('*/spending/connections/:id/check', ({ params }) => {
                calls.push(String(params['id']));
                return HttpResponse.json({ connection: connectionView({ id: 'conn-1', connectorName: 'Nubank', status: 'active' }) });
            }),
            http.post('*/spending/connections', () => {
                starts.push(1);
                return HttpResponse.json({}, { status: 201 });
            })
        );

        renderRouterAt('/bank-return?connection=conn-1&status=failed&inventado=1', { signedIn: true });

        expect(await screen.findByText('Nubank conectado')).toBeInTheDocument();
        expect(screen.queryByText('ativo')).not.toBeInTheDocument();
        expect(screen.getByText('Contas trazidas')).toBeInTheDocument();
        expect(screen.getByText('Itaú Conta •••• 1098')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Ver gastos' })).toHaveAttribute('href', '/spending');
        expect(screen.getByRole('link', { name: 'Ir para Bancos' })).toHaveAttribute('href', '/settings/banks');
        expect(calls).toEqual(['conn-1']);
        expect(starts).toEqual([]);
    });

    it('trata cancelled como aviso sem interromper o acompanhamento e descarta o aviso após renovação aceita', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const user: UserEvent = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
        const reauthCalls: string[] = [];
        let activeNow: boolean = false;
        server.use(
            http.post('*/spending/connections/:id/check', () =>
                HttpResponse.json({
                    connection: connectionView({
                        id: 'conn-cancel',
                        connectorName: 'Nubank',
                        status: activeNow ? 'active' : 'awaiting_authorization',
                        lastSuccessAt: activeNow ? '2026-10-01T12:00:00.000Z' : null,
                        accounts: activeNow ? [{ accountId: 'acc-1', name: 'Nubank Conta', kind: 'checking', numberLast4: '8765' }] : []
                    })
                })
            ),
            http.post('*/spending/connections/:id/reauthorize', ({ params }) => {
                reauthCalls.push(String(params['id']));
                return HttpResponse.json({
                    connection: connectionView({
                        id: 'conn-cancel',
                        connectorName: 'Nubank',
                        status: 'awaiting_authorization',
                        lastSuccessAt: null,
                        accounts: []
                    }),
                    authorizationUrl: null
                });
            })
        );

        renderRouterAt('/bank-return?connection=conn-cancel&cancelled=true', { signedIn: true });

        expect(await screen.findByText('Aguardando confirmação de Nubank')).toBeInTheDocument();
        expect(screen.getByText('Autorização cancelada')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Autorizar de novo' }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Autorizar Nubank de novo' });
        expect(within(dialog).getByText('Antes de ir ao banco')).toBeInTheDocument();
        expect(within(dialog).getByText(/Celcoin/)).toBeInTheDocument();
        expect(within(dialog).queryByLabelText('CPF')).not.toBeInTheDocument();
        expect(reauthCalls).toEqual([]);

        await user.click(within(dialog).getByRole('button', { name: 'Continuar para o banco' }));
        await waitFor(() => {
            expect(reauthCalls).toEqual(['conn-cancel']);
        });
        expect(screen.queryByText('Autorização cancelada')).not.toBeInTheDocument();

        activeNow = true;
        await advanceInSteps(4000);
        expect(await screen.findByText('Nubank conectado')).toBeInTheDocument();
    });

    it('mostra aviso de erro do banco quando a autorização ainda está pendente com parâmetro error', async () => {
        server.use(
            http.post('*/spending/connections/:id/check', () =>
                HttpResponse.json({
                    connection: connectionView({ id: 'conn-err', connectorName: 'Itaú', status: 'awaiting_authorization', accounts: [] })
                })
            )
        );

        renderRouterAt('/bank-return?connection=conn-err&error=bank_failed', { signedIn: true });

        expect(await screen.findByText('Aguardando confirmação de Itaú')).toBeInTheDocument();
        expect(screen.getByText('Não foi possível concluir no banco')).toBeInTheDocument();
    });

    it('em awaiting_authorization sem parâmetro oferece Verificar de novo e Autorizar de novo com aviso', async () => {
        const user: UserEvent = userEvent.setup();
        const reauthCalls: string[] = [];
        server.use(
            http.post('*/spending/connections/:id/check', () =>
                HttpResponse.json({
                    connection: connectionView({ id: 'conn-wait', connectorName: 'Itaú', status: 'awaiting_authorization', accounts: [] })
                })
            ),
            http.post('*/spending/connections/:id/reauthorize', ({ params }) => {
                reauthCalls.push(String(params['id']));
                return HttpResponse.json({
                    connection: connectionView({ id: 'conn-wait', connectorName: 'Itaú', status: 'awaiting_authorization', accounts: [] }),
                    authorizationUrl: 'https://bank.example/oauth/retry'
                });
            })
        );

        renderRouterAt('/bank-return?connection=conn-wait', { signedIn: true });

        expect(await screen.findByRole('button', { name: 'Verificar de novo' })).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Autorizar de novo' }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Autorizar Itaú de novo' });
        expect(within(dialog).getByText(/Celcoin/)).toBeInTheDocument();
        await user.click(within(dialog).getByRole('button', { name: 'Continuar para o banco' }));

        await waitFor(() => {
            expect(navigated.urls).toEqual(['https://bank.example/oauth/retry']);
        });
        expect(reauthCalls).toEqual(['conn-wait']);
    });

    it('para de consultar após 2 minutos com atraso, mantém foco em Verificar de novo e não repete aria-live', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const checks: number[] = [];
        server.use(
            http.post('*/spending/connections/:id/check', async () => {
                checks.push(Date.now());
                await delay(700);
                return HttpResponse.json({
                    connection: connectionView({ id: 'c1', connectorName: 'Itaú', status: 'awaiting_authorization', accounts: [] })
                });
            })
        );

        renderRouterAt('/bank-return?connection=c1', { signedIn: true });
        await advanceInSteps(2000);
        const checkButton: HTMLElement = await screen.findByRole('button', { name: 'Verificar de novo' });
        const liveRegion: HTMLElement = screen.getByRole('status');
        const initialAnnouncement: string | null = liveRegion.textContent;

        checkButton.focus();
        expect(checkButton).toHaveFocus();
        await advanceInSteps(9000);
        expect(checkButton).toHaveFocus();
        expect(checkButton).toBeEnabled();
        expect(liveRegion.textContent).toBe(initialAnnouncement);

        await advanceInSteps(115_000);
        const atTwoMinutes: number = checks.length;
        await advanceInSteps(120_000);

        expect(atTwoMinutes).toBeGreaterThan(2);
        expect(checks.length - atTwoMinutes).toBeLessThanOrEqual(1);
    }, 30_000);

    it('não anuncia pronto com conexão ativa antes da primeira importação e trata falha da primeira importação', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const user: UserEvent = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
        const syncs: string[] = [];
        let listCalls: number = 0;
        const pendingInitial: ConnectionView = connectionView({
            id: 'conn-init',
            connectorName: 'Nubank',
            status: 'active',
            syncing: false,
            lastSuccessAt: null,
            accounts: [],
            lastRun: null
        });
        const failedInitial: ConnectionView = {
            ...pendingInitial,
            lastRun: {
                trigger: 'initial',
                status: 'failed',
                startedAt: '2026-10-01T12:00:00.000Z',
                finishedAt: '2026-10-01T12:01:00.000Z',
                inserted: 0,
                failureCode: 'provider_error'
            }
        };
        server.use(
            http.post('*/spending/connections/:id/check', () => HttpResponse.json({ connection: pendingInitial })),
            http.get('*/spending/connections', () => {
                listCalls += 1;
                return HttpResponse.json({
                    credentials: notConfiguredCredentials(),
                    connections: [listCalls === 1 ? failedInitial : connectionView({ id: 'conn-init', connectorName: 'Nubank' })]
                });
            }),
            http.post('*/spending/connections/:id/sync', ({ params }) => {
                syncs.push(String(params['id']));
                return HttpResponse.json({ queued: true }, { status: 202 });
            })
        );

        renderRouterAt('/bank-return?connection=conn-init', { signedIn: true });

        expect(await screen.findByText('Trazendo contas e gastos de Nubank')).toBeInTheDocument();
        expect(screen.queryByText('Nubank conectado')).not.toBeInTheDocument();
        expect(screen.queryByText('Contas trazidas')).not.toBeInTheDocument();

        await advanceInSteps(3500);
        expect(await screen.findByText('Não foi possível trazer os gastos de Nubank')).toBeInTheDocument();
        expect(screen.queryByText('Nubank conectado')).not.toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Sincronizar agora' }));
        await waitFor(() => {
            expect(syncs).toEqual(['conn-init']);
        });
        expect(await screen.findByText('Atualização pedida')).toBeInTheDocument();

        await advanceInSteps(3500);
        expect(await screen.findByText('Nubank conectado')).toBeInTheDocument();
        expect(screen.getByText('Contas trazidas')).toBeInTheDocument();
    });

    it('repetir importação que falhou mantém consultas na janela mesmo com falha antiga até sincronizar e concluir', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const user: UserEvent = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
        let listCalls: number = 0;
        const failedRun: ConnectionView = connectionView({
            id: 'conn-retry-sync',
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
        });
        const syncingRun: ConnectionView = { ...failedRun, syncing: true, lastRun: null };
        server.use(
            http.post('*/spending/connections/:id/check', () => HttpResponse.json({ connection: failedRun })),
            http.post('*/spending/connections/:id/sync', () => HttpResponse.json({ queued: true }, { status: 202 })),
            http.get('*/spending/connections', () => {
                listCalls += 1;
                const next: ConnectionView =
                    listCalls === 1
                        ? failedRun
                        : listCalls === 2
                          ? syncingRun
                          : connectionView({ id: 'conn-retry-sync', connectorName: 'Nubank' });
                return HttpResponse.json({ credentials: notConfiguredCredentials(), connections: [next] });
            })
        );

        renderRouterAt('/bank-return?connection=conn-retry-sync', { signedIn: true });
        await screen.findByText('Não foi possível trazer os gastos de Nubank');

        await user.click(screen.getByRole('button', { name: 'Sincronizar agora' }));
        expect(await screen.findByText('Atualização pedida')).toBeInTheDocument();

        await advanceInSteps(3500);
        expect(listCalls).toBe(1);
        expect(screen.getByText('Não foi possível trazer os gastos de Nubank')).toBeInTheDocument();

        await advanceInSteps(3500);
        expect(await screen.findByText('Trazendo contas e gastos de Nubank')).toBeInTheDocument();

        await advanceInSteps(3500);
        expect(await screen.findByText('Nubank conectado')).toBeInTheDocument();
    });

    it('verificação automática lenta que termina depois da manual não apaga o erro mais novo nem retoma consultas', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const user: UserEvent = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
        let calls: number = 0;
        const slowAuto: { resolve: (() => void) | null } = { resolve: null };
        server.use(
            http.post('*/spending/connections/:id/check', async () => {
                calls += 1;
                if (calls === 1) {
                    return HttpResponse.json({
                        connection: connectionView({ id: 'c1', connectorName: 'Itaú', status: 'awaiting_authorization', accounts: [] })
                    });
                }
                if (calls === 2) {
                    await new Promise<void>((resolve: () => void): void => {
                        slowAuto.resolve = resolve;
                    });
                    return HttpResponse.json({
                        connection: connectionView({ id: 'c1', connectorName: 'Itaú', status: 'awaiting_authorization', accounts: [] })
                    });
                }
                return HttpResponse.json(problemBody('connections.provider_unavailable', 503), { status: 503 });
            })
        );

        renderRouterAt('/bank-return?connection=c1', { signedIn: true });
        await screen.findByText('Aguardando confirmação de Itaú');

        await advanceInSteps(3500);
        expect(slowAuto.resolve).not.toBeNull();

        await user.click(screen.getByRole('button', { name: 'Verificar de novo' }));
        expect(await screen.findByText('Não foi possível confirmar a conexão agora')).toBeInTheDocument();

        const countAfterManual: number = calls;
        act(() => {
            slowAuto.resolve?.();
        });
        await advanceInSteps(10_000);

        expect(screen.getByText('Não foi possível confirmar a conexão agora')).toBeInTheDocument();
        expect(calls).toBe(countAfterManual);
    });

    it('503 na primeira leitura e Tentar de novo mostra verificação em andamento sem dizer que a conexão não existe', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const user: UserEvent = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
        let calls: number = 0;
        server.use(
            http.post('*/spending/connections/:id/check', async () => {
                calls += 1;
                if (calls === 1) {
                    return HttpResponse.json(problemBody('connections.provider_unavailable', 503), { status: 503 });
                }
                await delay(4000);
                return HttpResponse.json({
                    connection: connectionView({ id: 'c1', connectorName: 'Itaú', status: 'awaiting_authorization', accounts: [] })
                });
            })
        );

        renderRouterAt('/bank-return?connection=c1', { signedIn: true });
        await user.click(await screen.findByRole('button', { name: 'Tentar de novo' }));

        await advanceInSteps(2000);
        expect(screen.getByText('Confirmando a conexão com o banco…')).toBeInTheDocument();
        expect(screen.queryByText('Não encontramos essa conexão')).not.toBeInTheDocument();

        await advanceInSteps(3000);
        expect(await screen.findByText('Aguardando confirmação de Itaú')).toBeInTheDocument();
    });

    it('renovar conexão que já ficou ativa atualiza o cartão em /bank-return', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const user: UserEvent = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
        server.use(
            http.post('*/spending/connections/:id/check', () =>
                HttpResponse.json({
                    connection: connectionView({ id: 'c1', connectorName: 'Itaú', status: 'awaiting_authorization', accounts: [] })
                })
            ),
            http.post('*/spending/connections/:id/reauthorize', () =>
                HttpResponse.json({
                    connection: connectionView({ id: 'c1', connectorName: 'Itaú', status: 'active' }),
                    authorizationUrl: null
                })
            )
        );

        renderRouterAt('/bank-return?connection=c1', { signedIn: true });
        await screen.findByText('Aguardando confirmação de Itaú');
        await advanceInSteps(126_000);

        await user.click(screen.getByRole('button', { name: 'Autorizar de novo' }));
        await user.click(await screen.findByRole('button', { name: 'Continuar para o banco' }));

        expect(await screen.findByText('Itaú conectado')).toBeInTheDocument();
        expect(screen.queryByText(/Aguardando confirmação/)).not.toBeInTheDocument();
    }, 30_000);

    it('renovar com 409 creation_in_progress verifica a conexão e atualiza o cartão em /bank-return', async () => {
        const user: UserEvent = userEvent.setup();
        let checks: number = 0;
        server.use(
            http.post('*/spending/connections/:id/check', () => {
                checks += 1;
                const connection: ConnectionView =
                    checks === 1
                        ? connectionView({ id: 'c1', connectorName: 'Itaú', status: 'awaiting_authorization', accounts: [] })
                        : connectionView({ id: 'c1', connectorName: 'Itaú', status: 'active' });
                return HttpResponse.json({ connection });
            }),
            http.post('*/spending/connections/:id/reauthorize', () =>
                HttpResponse.json(problemBody('connections.creation_in_progress', 409), { status: 409 })
            )
        );

        renderRouterAt('/bank-return?connection=c1', { signedIn: true });
        await screen.findByText('Aguardando confirmação de Itaú');

        await user.click(screen.getByRole('button', { name: 'Autorizar de novo' }));
        await user.click(await screen.findByRole('button', { name: 'Continuar para o banco' }));

        expect(await screen.findByText('Itaú conectado')).toBeInTheDocument();
        expect(checks).toBeGreaterThanOrEqual(2);
    });

    it('em StrictMode recomeça a verificação inicial após limpeza do efeito sem acusar conexão inexistente', async () => {
        let checks: number = 0;
        server.use(
            ...signedInHandlers(),
            http.post('*/spending/connections/:id/check', async () => {
                checks += 1;
                await delay(30);
                return HttpResponse.json({ connection: connectionView({ id: 'c-strict', connectorName: 'Itaú', status: 'active' }) });
            })
        );
        const client: QueryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
        registerRenderedClient(client);
        const router: AnyRouter = createRouter({
            routeTree,
            history: createMemoryHistory({ initialEntries: ['/bank-return?connection=c-strict'] })
        });

        render(
            <StrictMode>
                <QueryClientProvider client={client}>
                    <SessionProvider>
                        <LocaleSync />
                        <ToastProvider>
                            <RouterProvider router={router} />
                        </ToastProvider>
                    </SessionProvider>
                </QueryClientProvider>
            </StrictMode>
        );

        expect(await screen.findByText('Itaú conectado')).toBeInTheDocument();
        expect(screen.queryByText('Não encontramos essa conexão')).not.toBeInTheDocument();
        expect(checks).toBeGreaterThanOrEqual(1);
    });

    it('repetir importação que falhou após consulta automática e sair para Bancos continua consultando até concluir', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const user: UserEvent = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
        const initialSyncing: ConnectionView = connectionView({
            id: 'conn-retry-banks',
            connectorName: 'Nubank',
            status: 'active',
            syncing: true,
            lastSuccessAt: null,
            lastRun: null,
            accounts: []
        });
        const failedRun: ConnectionView = connectionView({
            id: 'conn-retry-banks',
            connectorName: 'Nubank',
            status: 'active',
            syncing: false,
            lastSuccessAt: null,
            lastRun: {
                trigger: 'manual',
                startedAt: '2026-04-12T10:00:00Z',
                finishedAt: '2026-04-12T10:01:00Z',
                status: 'failed',
                inserted: 0,
                failureCode: 'provider_error'
            },
            accounts: []
        });
        const ready: ConnectionView = connectionView({
            id: 'conn-retry-banks',
            connectorName: 'Nubank',
            status: 'active',
            syncing: false,
            lastSuccessAt: new Date().toISOString()
        });
        let listCalls: number = 0;
        server.use(
            http.post('*/spending/connections/:id/check', () => HttpResponse.json({ connection: initialSyncing })),
            http.post('*/spending/connections/:id/sync', () => HttpResponse.json({ queued: true })),
            http.get('*/spending/connections', () => {
                listCalls += 1;
                const next: ConnectionView = listCalls <= 3 ? failedRun : listCalls === 4 ? initialSyncing : ready;
                return HttpResponse.json({ credentials: notConfiguredCredentials(), connections: [next] });
            })
        );

        renderRouterAt('/bank-return?connection=conn-retry-banks', { signedIn: true });
        expect(await screen.findByText('Trazendo contas e gastos de Nubank')).toBeInTheDocument();

        await advanceInSteps(3500);
        expect(await screen.findByText('Não foi possível trazer os gastos de Nubank')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Sincronizar agora' }));
        expect(await screen.findByText('Atualização pedida')).toBeInTheDocument();

        await advanceInSteps(3500);
        expect(listCalls).toBeGreaterThanOrEqual(2);

        await user.click(screen.getByRole('link', { name: 'Ir para Bancos' }));
        await screen.findByRole('region', { name: 'Bancos conectados' });
        const row: HTMLElement = screen.getByText('Nubank', { selector: 'b' }).closest('li') as HTMLElement;

        await advanceInSteps(3500);
        expect(within(row).getByText('sincronizando…')).toBeInTheDocument();

        await advanceInSteps(3500);
        await waitFor(() => {
            expect(within(row).getByText(/^atualizado (hoje|em)/i)).toBeInTheDocument();
        });
        expect(within(row).queryByText('sincronizando…')).not.toBeInTheDocument();
        expect(within(row).queryByText('A última atualização falhou.')).not.toBeInTheDocument();
    }, 30_000);

    it('passada a janela após repetir falha sem conexão sincronizando para consultas e não mostra ainda sincronizando', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const user: UserEvent = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
        const failedRun: ConnectionView = connectionView({
            id: 'conn-retry-expire',
            connectorName: 'Nubank',
            status: 'active',
            syncing: false,
            lastSuccessAt: null,
            lastRun: {
                trigger: 'manual',
                startedAt: '2026-04-12T10:00:00Z',
                finishedAt: '2026-04-12T10:01:00Z',
                status: 'failed',
                inserted: 0,
                failureCode: 'provider_error'
            },
            accounts: []
        });
        let listCalls: number = 0;
        server.use(
            http.post('*/spending/connections/:id/check', () => HttpResponse.json({ connection: failedRun })),
            http.post('*/spending/connections/:id/sync', () => HttpResponse.json({ queued: true })),
            http.get('*/spending/connections', () => {
                listCalls += 1;
                return HttpResponse.json({ credentials: notConfiguredCredentials(), connections: [failedRun] });
            })
        );

        renderRouterAt('/bank-return?connection=conn-retry-expire', { signedIn: true });
        await screen.findByText('Não foi possível trazer os gastos de Nubank');

        await user.click(screen.getByRole('button', { name: 'Sincronizar agora' }));
        expect(await screen.findByText('Atualização pedida')).toBeInTheDocument();

        await advanceInSteps(126_000);
        const callsAtWindowEnd: number = listCalls;
        expect(callsAtWindowEnd).toBeGreaterThan(0);
        expect(screen.queryByText('Ainda sincronizando, volte em alguns minutos.')).not.toBeInTheDocument();

        await advanceInSteps(15_000);
        expect(listCalls).toBe(callsAtWindowEnd);
    }, 30_000);

    it('reage à abertura atrasada da janela de sincronização sem nova renderização manual', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const failedRun: ConnectionView = connectionView({
            id: 'c-reactive',
            connectorName: 'Itaú',
            status: 'active',
            syncing: false,
            lastSuccessAt: null,
            lastRun: {
                trigger: 'manual',
                startedAt: '2026-04-12T10:00:00Z',
                finishedAt: '2026-04-12T10:01:00Z',
                status: 'failed',
                inserted: 0,
                failureCode: 'provider_error'
            },
            accounts: []
        });
        const ready: ConnectionView = connectionView({ id: 'c-reactive', connectorName: 'Itaú', status: 'active', syncing: false });
        let listCalls: number = 0;
        server.use(
            ...signedInHandlers(),
            http.post('*/spending/connections/:id/check', () => HttpResponse.json({ connection: failedRun })),
            http.get('*/spending/connections', () => {
                listCalls += 1;
                return HttpResponse.json({ credentials: notConfiguredCredentials(), connections: [ready] });
            })
        );
        const client: QueryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
        registerRenderedClient(client);
        const router: AnyRouter = createRouter({
            routeTree,
            history: createMemoryHistory({ initialEntries: ['/bank-return?connection=c-reactive'] })
        });
        render(
            <QueryClientProvider client={client}>
                <SessionProvider>
                    <LocaleSync />
                    <ToastProvider>
                        <RouterProvider router={router} />
                    </ToastProvider>
                </SessionProvider>
            </QueryClientProvider>
        );

        await screen.findByText('Não foi possível trazer os gastos de Itaú');
        await advanceInSteps(4000);
        expect(listCalls).toBe(0);

        act(() => {
            markSyncRequested(client);
        });
        await advanceInSteps(4000);

        expect(listCalls).toBeGreaterThan(0);
        expect(await screen.findByText('Itaú conectado')).toBeInTheDocument();
    }, 30_000);

    it('consulta dentro da janela mesmo quando a conexão já tem sucesso anterior e última execução com falha', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const readyWithFailedRun: ConnectionView = connectionView({
            id: 'c-ready-fail',
            connectorName: 'Itaú',
            status: 'active',
            syncing: false,
            lastSuccessAt: '2026-04-10T10:00:00Z',
            lastRun: {
                trigger: 'manual',
                startedAt: '2026-04-12T10:00:00Z',
                finishedAt: '2026-04-12T10:01:00Z',
                status: 'failed',
                inserted: 0,
                failureCode: 'provider_error'
            },
            accounts: [{ accountId: 'acc-old', name: 'Conta Antiga', kind: 'checking', numberLast4: '1111' }]
        });
        const refreshed: ConnectionView = connectionView({
            id: 'c-ready-fail',
            connectorName: 'Itaú',
            status: 'active',
            syncing: false,
            lastSuccessAt: '2026-04-12T10:05:00Z',
            lastRun: null,
            accounts: [{ accountId: 'acc-new', name: 'Conta Nova', kind: 'checking', numberLast4: '2222' }]
        });
        let listCalls: number = 0;
        server.use(
            ...signedInHandlers(),
            http.post('*/spending/connections/:id/check', () => HttpResponse.json({ connection: readyWithFailedRun })),
            http.get('*/spending/connections', () => {
                listCalls += 1;
                return HttpResponse.json({ credentials: notConfiguredCredentials(), connections: [refreshed] });
            })
        );
        const client: QueryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
        registerRenderedClient(client);
        markSyncRequested(client);
        const router: AnyRouter = createRouter({
            routeTree,
            history: createMemoryHistory({ initialEntries: ['/bank-return?connection=c-ready-fail'] })
        });
        render(
            <QueryClientProvider client={client}>
                <SessionProvider>
                    <LocaleSync />
                    <ToastProvider>
                        <RouterProvider router={router} />
                    </ToastProvider>
                </SessionProvider>
            </QueryClientProvider>
        );

        expect(await screen.findByText(/Conta Antiga/)).toBeInTheDocument();
        await advanceInSteps(4000);

        expect(listCalls).toBeGreaterThan(0);
        expect(await screen.findByText(/Conta Nova/)).toBeInTheDocument();
    }, 30_000);

    it('conclusão no retorno invalida Gastos uma única vez e as consultas seguintes nenhuma', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const user: UserEvent = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
        const failedRun: ConnectionView = connectionView({
            id: 'c-once',
            connectorName: 'Itaú',
            status: 'active',
            syncing: false,
            lastSuccessAt: null,
            accounts: [],
            lastRun: {
                trigger: 'manual',
                startedAt: '2026-04-12T10:00:00Z',
                finishedAt: '2026-04-12T10:01:00Z',
                status: 'failed',
                inserted: 0,
                failureCode: 'provider_error'
            }
        });
        const ready: ConnectionView = connectionView({
            id: 'c-once',
            connectorName: 'Itaú',
            status: 'active',
            syncing: false,
            lastSuccessAt: '2026-04-12T10:05:00Z'
        });
        let current: ConnectionView = failedRun;
        let listCalls: number = 0;
        server.use(
            http.post('*/spending/connections/:id/check', () => HttpResponse.json({ connection: current })),
            http.post('*/spending/connections/:id/sync', () => HttpResponse.json({ queued: true })),
            http.get('*/spending/connections', () => {
                listCalls += 1;
                return HttpResponse.json({ credentials: notConfiguredCredentials(), connections: [current] });
            })
        );

        renderRouterAt('/bank-return?connection=c-once', { signedIn: true });
        await user.click(await screen.findByRole('button', { name: 'Sincronizar agora' }));
        await advanceInSteps(3500);

        const spy: MockInstance = vi.spyOn(QueryClient.prototype, 'invalidateQueries');
        const txKey: string = JSON.stringify(spendingKeys.transactionLists());
        const countTxInvalidations = (): number =>
            spy.mock.calls.filter(
                (c: unknown[]): boolean => JSON.stringify((c[0] as { queryKey?: unknown } | undefined)?.queryKey) === txKey
            ).length;

        current = ready;
        await advanceInSteps(3500);
        expect(await screen.findByText('Itaú conectado')).toBeInTheDocument();
        expect(countTxInvalidations()).toBe(1);

        const callsAfterReady: number = listCalls;
        await advanceInSteps(12_000);
        const totalTxInvalidations: number = countTxInvalidations();
        spy.mockRestore();

        expect(listCalls).toBeGreaterThan(callsAfterReady);
        expect(totalTxInvalidations).toBe(1);
    }, 30_000);

    it('busca lenta de Gastos (3,6 s) chega ao valor novo sem ser cancelada pelas consultas do retorno', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const user: UserEvent = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
        const failedRun: ConnectionView = connectionView({
            id: 'c-slow-tx',
            connectorName: 'Itaú',
            status: 'active',
            syncing: false,
            lastSuccessAt: null,
            accounts: [],
            lastRun: {
                trigger: 'manual',
                startedAt: '2026-04-12T10:00:00Z',
                finishedAt: '2026-04-12T10:01:00Z',
                status: 'failed',
                inserted: 0,
                failureCode: 'provider_error'
            }
        });
        const ready: ConnectionView = connectionView({
            id: 'c-slow-tx',
            connectorName: 'Itaú',
            status: 'active',
            syncing: false,
            lastSuccessAt: '2026-04-12T10:05:00Z'
        });
        let current: ConnectionView = failedRun;
        let txVersion: number = 0;
        server.use(
            ...signedInHandlers(),
            http.post('*/spending/connections/:id/check', () => HttpResponse.json({ connection: current })),
            http.post('*/spending/connections/:id/sync', () => HttpResponse.json({ queued: true })),
            http.get('*/spending/connections', () => HttpResponse.json({ credentials: notConfiguredCredentials(), connections: [current] }))
        );
        function SlowSpendingObserver(): ReactElement {
            const query: UseQueryResult<string> = useQuery({
                queryKey: spendingKeys.transactionLists(),
                queryFn: async ({ signal }): Promise<string> => {
                    txVersion += 1;
                    const label: string = txVersion === 1 ? 'gastos-antigos' : 'gastos-novos';
                    if (txVersion > 1) {
                        await new Promise<void>((resolve: () => void, reject: (reason?: unknown) => void): void => {
                            const timer: ReturnType<typeof setTimeout> = setTimeout(resolve, 3600);
                            signal.addEventListener('abort', (): void => {
                                clearTimeout(timer);
                                reject(new DOMException('aborted', 'AbortError'));
                            });
                        });
                    }
                    return label;
                }
            });
            return <output data-testid="slow-spending">{query.data ?? ''}</output>;
        }
        const client: QueryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
        registerRenderedClient(client);
        const router: AnyRouter = createRouter({
            routeTree,
            history: createMemoryHistory({ initialEntries: ['/bank-return?connection=c-slow-tx'] })
        });
        render(
            <QueryClientProvider client={client}>
                <SessionProvider>
                    <LocaleSync />
                    <ToastProvider>
                        <RouterProvider router={router} />
                        <SlowSpendingObserver />
                    </ToastProvider>
                </SessionProvider>
            </QueryClientProvider>
        );

        await screen.findByText('gastos-antigos');
        await user.click(await screen.findByRole('button', { name: 'Sincronizar agora' }));
        await advanceInSteps(3500);

        current = ready;
        await advanceInSteps(12_000);

        expect(screen.getByTestId('slow-spending')).toHaveTextContent('gastos-novos');
    }, 30_000);

    it('503 automático depois do sucesso mantém a tela conectada e tenta de novo na próxima consulta', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const user: UserEvent = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
        const failedRun: ConnectionView = connectionView({
            id: 'c-503-after-ok',
            connectorName: 'Itaú',
            status: 'active',
            syncing: false,
            lastSuccessAt: null,
            accounts: [],
            lastRun: {
                trigger: 'manual',
                startedAt: '2026-04-12T10:00:00Z',
                finishedAt: '2026-04-12T10:01:00Z',
                status: 'failed',
                inserted: 0,
                failureCode: 'provider_error'
            }
        });
        const readyOld: ConnectionView = connectionView({
            id: 'c-503-after-ok',
            connectorName: 'Itaú',
            status: 'active',
            syncing: false,
            lastSuccessAt: '2026-04-12T10:05:00Z',
            accounts: [{ accountId: 'a1', name: 'Conta Inicial', kind: 'checking', numberLast4: '1111' }]
        });
        const readyNew: ConnectionView = connectionView({
            ...readyOld,
            lastSuccessAt: '2026-04-12T10:06:00Z',
            accounts: [{ accountId: 'a2', name: 'Conta Atualizada', kind: 'checking', numberLast4: '2222' }]
        });
        let step: number = 0;
        server.use(
            http.post('*/spending/connections/:id/check', () => HttpResponse.json({ connection: failedRun })),
            http.post('*/spending/connections/:id/sync', () => HttpResponse.json({ queued: true })),
            http.get('*/spending/connections', () => {
                step += 1;
                if (step === 1) {
                    return HttpResponse.json({ credentials: notConfiguredCredentials(), connections: [readyOld] });
                }
                if (step === 2) {
                    return HttpResponse.json(problemBody('connections.provider_unavailable', 503), { status: 503 });
                }
                return HttpResponse.json({ credentials: notConfiguredCredentials(), connections: [readyNew] });
            })
        );

        renderRouterAt('/bank-return?connection=c-503-after-ok', { signedIn: true });
        await user.click(await screen.findByRole('button', { name: 'Sincronizar agora' }));

        await advanceInSteps(3500);
        expect(await screen.findByText('Itaú conectado')).toBeInTheDocument();
        expect(screen.getByText(/Conta Inicial/)).toBeInTheDocument();

        await advanceInSteps(3500);
        expect(step).toBeGreaterThanOrEqual(2);
        expect(screen.getByText('Itaú conectado')).toBeInTheDocument();
        expect(screen.queryByText('Não foi possível confirmar a conexão agora')).not.toBeInTheDocument();

        await advanceInSteps(3500);
        expect(await screen.findByText(/Conta Atualizada/)).toBeInTheDocument();
    }, 30_000);

    it('ao concluir 113 s após o pedido e receber 503 depois, encerra consultas no prazo do pedido mantendo conectado', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const client: QueryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
        registerRenderedClient(client);
        const requestedAt: number = Date.now();
        markSyncRequested(client, requestedAt);
        await advanceInSteps(110_000);

        const syncingConn: ConnectionView = connectionView({
            id: 'c-shorten',
            connectorName: 'Itaú',
            status: 'active',
            syncing: true,
            lastSuccessAt: null,
            accounts: []
        });
        const readyConn: ConnectionView = connectionView({
            id: 'c-shorten',
            connectorName: 'Itaú',
            status: 'active',
            syncing: false,
            lastSuccessAt: new Date().toISOString()
        });
        const getTimes: number[] = [];
        server.use(
            ...signedInHandlers(),
            http.post('*/spending/connections/:id/check', () => HttpResponse.json({ connection: syncingConn })),
            http.get('*/spending/connections', () => {
                getTimes.push(Date.now());
                if (getTimes.length === 1) {
                    return HttpResponse.json({ credentials: notConfiguredCredentials(), connections: [readyConn] });
                }
                return HttpResponse.json(problemBody('connections.provider_unavailable', 503), { status: 503 });
            })
        );
        const router: AnyRouter = createRouter({
            routeTree,
            history: createMemoryHistory({ initialEntries: ['/bank-return?connection=c-shorten'] })
        });
        render(
            <QueryClientProvider client={client}>
                <SessionProvider>
                    <LocaleSync />
                    <ToastProvider>
                        <RouterProvider router={router} />
                    </ToastProvider>
                </SessionProvider>
            </QueryClientProvider>
        );

        expect(await screen.findByText('Trazendo contas e gastos de Itaú')).toBeInTheDocument();

        await advanceInSteps(3500);
        expect(await screen.findByText('Itaú conectado')).toBeInTheDocument();

        await advanceInSteps(30_000);
        expect(getTimes.length).toBeGreaterThanOrEqual(2);
        expect(getTimes.every((t: number): boolean => t < requestedAt + 120_000)).toBe(true);
        expect(screen.getByText('Itaú conectado')).toBeInTheDocument();
    }, 30_000);

    it('ao voltar a sincronizar antes do fim da janela do pedido, acompanha até concluir depois dos 120 s', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const client: QueryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
        registerRenderedClient(client);
        const requestedAt: number = Date.now();
        markSyncRequested(client, requestedAt);
        await advanceInSteps(50_000);

        const syncingConn: ConnectionView = connectionView({
            id: 'c-resync',
            connectorName: 'Itaú',
            status: 'active',
            syncing: true,
            lastSuccessAt: null,
            accounts: []
        });
        const failedConn: ConnectionView = connectionView({
            id: 'c-resync',
            connectorName: 'Itaú',
            status: 'active',
            syncing: false,
            lastSuccessAt: null,
            accounts: [],
            lastRun: {
                trigger: 'manual',
                startedAt: '2026-04-12T10:00:00Z',
                finishedAt: '2026-04-12T10:01:00Z',
                status: 'failed',
                inserted: 0,
                failureCode: 'provider_error'
            }
        });
        const readyConn: ConnectionView = connectionView({
            id: 'c-resync',
            connectorName: 'Itaú',
            status: 'active',
            syncing: false,
            lastSuccessAt: new Date().toISOString()
        });
        server.use(
            ...signedInHandlers(),
            http.post('*/spending/connections/:id/check', () => HttpResponse.json({ connection: syncingConn })),
            http.get('*/spending/connections', () => {
                const elapsed: number = Date.now() - requestedAt;
                const current: ConnectionView = elapsed >= 125_000 ? readyConn : elapsed >= 116_000 ? syncingConn : failedConn;
                return HttpResponse.json({ credentials: notConfiguredCredentials(), connections: [current] });
            })
        );
        const router: AnyRouter = createRouter({
            routeTree,
            history: createMemoryHistory({ initialEntries: ['/bank-return?connection=c-resync'] })
        });
        render(
            <QueryClientProvider client={client}>
                <SessionProvider>
                    <LocaleSync />
                    <ToastProvider>
                        <RouterProvider router={router} />
                    </ToastProvider>
                </SessionProvider>
            </QueryClientProvider>
        );

        expect(await screen.findByText('Trazendo contas e gastos de Itaú')).toBeInTheDocument();

        await advanceInSteps(4000);
        expect(await screen.findByText('Não foi possível trazer os gastos de Itaú')).toBeInTheDocument();

        await advanceInSteps(63_000);
        expect(await screen.findByText('Trazendo contas e gastos de Itaú')).toBeInTheDocument();

        await advanceInSteps(12_000);
        expect(await screen.findByText('Itaú conectado')).toBeInTheDocument();
        expect(screen.queryByText('Ainda sincronizando, volte em alguns minutos.')).not.toBeInTheDocument();
    }, 30_000);

    it('mostra erro 503 depois que a conexão já está na tela e para as consultas automáticas', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const user: UserEvent = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
        let calls: number = 0;
        server.use(
            http.post('*/spending/connections/:id/check', () => {
                calls += 1;
                return calls === 1
                    ? HttpResponse.json({
                          connection: connectionView({ id: 'c1', connectorName: 'Itaú', status: 'awaiting_authorization', accounts: [] })
                      })
                    : HttpResponse.json(problemBody('connections.provider_unavailable', 503), { status: 503 });
            })
        );

        renderRouterAt('/bank-return?connection=c1', { signedIn: true });

        await user.click(await screen.findByRole('button', { name: 'Verificar de novo' }));
        expect(await screen.findByText('Não foi possível confirmar a conexão agora')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Ir para Bancos' })).toBeInTheDocument();

        const afterError: number = calls;
        await advanceInSteps(10_000);
        expect(calls).toBe(afterError);
    });

    it('mostra erro 404 depois que a conexão já está na tela, oferece Ir para Bancos e para consultas', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        let calls: number = 0;
        server.use(
            http.post('*/spending/connections/:id/check', () => {
                calls += 1;
                return calls === 1
                    ? HttpResponse.json({
                          connection: connectionView({ id: 'c1', connectorName: 'Itaú', status: 'awaiting_authorization', accounts: [] })
                      })
                    : HttpResponse.json(problemBody('connections.connection_not_found', 404), { status: 404 });
            })
        );

        renderRouterAt('/bank-return?connection=c1', { signedIn: true });
        await screen.findByText('Aguardando confirmação de Itaú');

        await advanceInSteps(3500);
        expect(await screen.findByText('Não encontramos essa conexão')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Ir para Bancos' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Tentar de novo' })).not.toBeInTheDocument();

        const afterError: number = calls;
        await advanceInSteps(10_000);
        expect(calls).toBe(afterError);
    });

    it('mostra autorização vencida sem chip repetido e sem contas trazidas e oferece Autorizar de novo', async () => {
        server.use(
            http.post('*/spending/connections/:id/check', () =>
                HttpResponse.json({
                    connection: connectionView({ id: 'conn-exp', connectorName: 'Itaú', status: 'expired' })
                })
            )
        );

        renderRouterAt('/bank-return?connection=conn-exp', { signedIn: true });

        expect(await screen.findByText('A autorização venceu')).toBeInTheDocument();
        expect(screen.queryByText('autorização vencida')).not.toBeInTheDocument();
        expect(screen.queryByText('Contas trazidas')).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Autorizar de novo' })).toBeInTheDocument();
    });

    it('lida com ausência de connection ou parâmetros inventados sem quebrar', async () => {
        renderRouterAt('/bank-return?foo=bar&baz=123', { signedIn: true });

        expect(await screen.findByText('Não encontramos essa conexão')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Ir para Bancos' })).toHaveAttribute('href', '/settings/banks');
    });

    it('lida com 404 na checagem', async () => {
        server.use(
            http.post('*/spending/connections/:id/check', () =>
                HttpResponse.json(problemBody('connections.connection_not_found', 404), { status: 404 })
            )
        );
        renderRouterAt('/bank-return?connection=missing', { signedIn: true });

        expect(await screen.findByText('Não encontramos essa conexão')).toBeInTheDocument();
    });

    it('lida com 503 provider_disabled na checagem', async () => {
        server.use(
            http.post('*/spending/connections/:id/check', () =>
                HttpResponse.json(problemBody('connections.provider_disabled', 503), { status: 503 })
            )
        );
        renderRouterAt('/bank-return?connection=conn-1', { signedIn: true });

        expect(await screen.findByText('Conexão automática indisponível nesta instalação')).toBeInTheDocument();
    });

    it('mostra sincronização em andamento e atualiza quando conclui', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const syncing: ConnectionView = connectionView({
            id: 'conn-sync',
            connectorName: 'Nubank',
            status: 'active',
            syncing: true,
            lastSuccessAt: null,
            accounts: []
        });
        const ready: ConnectionView = connectionView({
            id: 'conn-sync',
            connectorName: 'Nubank',
            status: 'active',
            syncing: false
        });
        server.use(
            http.post('*/spending/connections/:id/check', () => HttpResponse.json({ connection: syncing })),
            http.get('*/spending/connections', () => HttpResponse.json({ credentials: notConfiguredCredentials(), connections: [ready] }))
        );

        renderRouterAt('/bank-return?connection=conn-sync', { signedIn: true });

        expect(await screen.findByText('Trazendo contas e gastos de Nubank')).toBeInTheDocument();
        await advanceInSteps(3500);
        expect(await screen.findByText('Nubank conectado')).toBeInTheDocument();
    });

    it('não chama check para usuário somente leitura', async () => {
        const checks: number[] = [];
        server.use(
            http.get('*/auth/me', () => HttpResponse.json(sessionIdentity({ role: 'viewer' }))),
            ...signedInHandlers(),
            http.post('*/spending/connections/:id/check', () => {
                checks.push(1);
                return HttpResponse.json({ connection: connectionView() });
            })
        );

        renderRouterAt('/bank-return?connection=conn-1');

        expect(await screen.findByText('Só quem edita a conta pode concluir a conexão')).toBeInTheDocument();
        expect(checks).toEqual([]);
    });

    it('se a sessão caiu, redireciona para o login preservando /bank-return?connection=id', async () => {
        const router: AnyRouter = renderRouterAt('/bank-return?connection=conn-42');

        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/login');
        });
        expect(router.state.location.search).toEqual({ redirect: '/bank-return?connection=conn-42' });
    });

    it('com o primeiro uso ativo em bankConnect permanece em /bank-return e oferece Voltar à conversa', async () => {
        server.use(
            http.get('*/onboarding', () =>
                HttpResponse.json({
                    status: 'welcome',
                    startedAt: null,
                    steps: { assets: { doneAt: null, skippedAt: null }, banks: { doneAt: null, skippedAt: null } },
                    completedAt: null,
                    dismissedAt: null,
                    sample: { active: false, available: false },
                    script: { status: 'active', step: 'bankConnect', remainingSteps: 2, pending: [] }
                })
            ),
            http.post('*/spending/connections/:id/check', () =>
                HttpResponse.json({
                    connection: connectionView({
                        id: 'conn-onb',
                        connectorName: 'Nubank',
                        status: 'active',
                        syncing: true,
                        lastSuccessAt: null,
                        accounts: []
                    })
                })
            )
        );

        const router: AnyRouter = renderRouterAt('/bank-return?connection=conn-onb', { signedIn: true });

        expect(await screen.findByText('Trazendo contas e gastos de Nubank')).toBeInTheDocument();
        expect(router.state.location.pathname).toBe('/bank-return');
        expect(screen.getByRole('link', { name: 'Voltar à conversa' })).toHaveAttribute('href', '/onboarding');
        expect(screen.queryByRole('link', { name: 'Ir para Bancos' })).not.toBeInTheDocument();
    });

    it('com status closed mas roteiro ativo em bankConnect ainda oferece Voltar à conversa', async () => {
        server.use(
            http.get('*/onboarding', () =>
                HttpResponse.json({
                    status: 'closed',
                    startedAt: null,
                    steps: { assets: { doneAt: '2026-10-01T12:00:00.000Z', skippedAt: null }, banks: { doneAt: null, skippedAt: null } },
                    completedAt: '2026-10-01T12:00:00.000Z',
                    dismissedAt: null,
                    sample: { active: false, available: false },
                    script: { status: 'active', step: 'bankConnect', remainingSteps: 2, pending: [] }
                })
            ),
            http.post('*/spending/connections/:id/check', () =>
                HttpResponse.json({
                    connection: connectionView({ id: 'conn-onb-2', connectorName: 'Nubank', status: 'active' })
                })
            )
        );

        renderRouterAt('/bank-return?connection=conn-onb-2', { signedIn: true });

        expect(await screen.findByText('Nubank conectado')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Voltar à conversa' })).toHaveAttribute('href', '/onboarding');
        expect(screen.queryByRole('link', { name: 'Ir para Bancos' })).not.toBeInTheDocument();
    });

    it('vencida que nunca autorizou volta para Bancos com texto verdadeiro e sem Autorizar de novo', async () => {
        server.use(
            http.post('*/spending/connections/:id/check', () =>
                HttpResponse.json({
                    connection: connectionView({
                        id: 'conn-exp-new',
                        connectorName: 'Itaú',
                        status: 'expired',
                        statusReason: 'authorization_expired',
                        lastSuccessAt: null,
                        accounts: [],
                        lastRun: null
                    })
                })
            )
        );

        renderRouterAt('/bank-return?connection=conn-exp-new', { signedIn: true });

        expect(await screen.findByText('A autorização venceu')).toBeInTheDocument();
        expect(
            screen.getByText('O prazo para concluir no banco terminou. Volte para Bancos para conectar Itaú de novo.')
        ).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Ir para Bancos' })).toHaveAttribute('href', '/settings/banks');
        expect(screen.queryByRole('button', { name: 'Autorizar de novo' })).not.toBeInTheDocument();
    });

    it('vencida que nunca autorizou com conversa em andamento volta à conversa sem Autorizar de novo', async () => {
        server.use(
            http.get('*/onboarding', () =>
                HttpResponse.json({
                    status: 'welcome',
                    startedAt: null,
                    steps: { assets: { doneAt: null, skippedAt: null }, banks: { doneAt: null, skippedAt: null } },
                    completedAt: null,
                    dismissedAt: null,
                    sample: { active: false, available: false },
                    script: { status: 'active', step: 'bankConnect', remainingSteps: 2, pending: [] }
                })
            ),
            http.post('*/spending/connections/:id/check', () =>
                HttpResponse.json({
                    connection: connectionView({
                        id: 'conn-exp-onb',
                        connectorName: 'Itaú',
                        status: 'expired',
                        statusReason: 'authorization_expired',
                        lastSuccessAt: null,
                        accounts: [],
                        lastRun: null
                    })
                })
            )
        );

        renderRouterAt('/bank-return?connection=conn-exp-onb', { signedIn: true });

        expect(await screen.findByText('A autorização venceu')).toBeInTheDocument();
        expect(
            screen.getByText('O prazo para concluir no banco terminou. Volte à conversa para conectar Itaú de novo.')
        ).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Voltar à conversa' })).toHaveAttribute('href', '/onboarding');
        expect(screen.queryByRole('button', { name: 'Autorizar de novo' })).not.toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Ir para Bancos' })).not.toBeInTheDocument();
    });
});
