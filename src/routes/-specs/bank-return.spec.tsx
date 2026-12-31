import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { AnyRouter } from '@tanstack/react-router';
import { http, HttpResponse } from 'msw';
import type { ConnectionView } from '@/features/spending/types';
import { sessionIdentity } from '../../../test/fixtures/auth';
import { connectionView } from '../../../test/fixtures/spending';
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

    it('mostra cancelamento quando a autorização ainda está pendente e permite autorizar de novo', async () => {
        const user: UserEvent = userEvent.setup();
        const reauthCalls: string[] = [];
        server.use(
            http.post('*/spending/connections/:id/check', () =>
                HttpResponse.json({
                    connection: connectionView({
                        id: 'conn-cancel',
                        connectorName: 'Nubank',
                        status: 'awaiting_authorization',
                        accounts: []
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
                        accounts: []
                    }),
                    authorizationUrl: 'https://bank.example/oauth/retry'
                });
            })
        );

        renderRouterAt('/bank-return?connection=conn-cancel&cancelled=true', { signedIn: true });

        expect(await screen.findByText('Autorização cancelada')).toBeInTheDocument();
        expect(reauthCalls).toEqual([]);

        await user.click(screen.getByRole('button', { name: 'Autorizar de novo' }));
        await waitFor(() => {
            expect(navigated.urls).toEqual(['https://bank.example/oauth/retry']);
        });
        expect(reauthCalls).toEqual(['conn-cancel']);
    });

    it('mostra erro do banco quando a autorização ainda está pendente com parâmetro error', async () => {
        server.use(
            http.post('*/spending/connections/:id/check', () =>
                HttpResponse.json({
                    connection: connectionView({ id: 'conn-err', connectorName: 'Itaú', status: 'awaiting_authorization', accounts: [] })
                })
            )
        );

        renderRouterAt('/bank-return?connection=conn-err&error=bank_failed', { signedIn: true });

        expect(await screen.findByText('Não foi possível concluir no banco')).toBeInTheDocument();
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
        const syncing: ConnectionView = connectionView({
            id: 'conn-sync',
            connectorName: 'Nubank',
            status: 'active',
            syncing: true,
            accounts: []
        });
        server.use(
            http.post('*/spending/connections/:id/check', () => HttpResponse.json({ connection: syncing })),
            http.get('*/spending/connections', () =>
                HttpResponse.json({
                    credentials: { configured: false, clientIdHint: null, status: null, lastVerifiedAt: null, updatedAt: null },
                    connections: [syncing]
                })
            )
        );

        renderRouterAt('/bank-return?connection=conn-sync', { signedIn: true });

        expect(await screen.findByText('Autorização confirmada em Nubank')).toBeInTheDocument();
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
