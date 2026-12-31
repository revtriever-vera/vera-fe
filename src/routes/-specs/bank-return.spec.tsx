import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { AnyRouter } from '@tanstack/react-router';
import { delay, http, HttpResponse } from 'msw';
import type { ConnectionView } from '@/features/spending/types';
import { sessionIdentity } from '../../../test/fixtures/auth';
import { connectionView, notConfiguredCredentials } from '../../../test/fixtures/spending';
import { problemBody } from '../../../test/helpers/rules-api';
import { signedInHandlers } from '../../../test/msw/handlers/auth.handlers';
import { server } from '../../../test/msw/server';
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
        expect(await screen.findByText('Trazendo contas e gastos de Nubank')).toBeInTheDocument();

        await advanceInSteps(3500);
        expect(await screen.findByText('Nubank conectado')).toBeInTheDocument();
        expect(screen.getByText('Contas trazidas')).toBeInTheDocument();
    });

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
});
