import { afterEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { onlineManager } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { ApiError } from '@/shared/lib/api/api-error';
import { tokenStore } from '@/shared/lib/api/token-store';
import type { ConnectionView } from '@/features/spending/types';
import {
    authorizationResponse,
    canonicalInstitutions,
    connectionView,
    notConfiguredCredentials
} from '../../../../../test/fixtures/spending';
import { server } from '../../../../../test/msw/server';
import { createQueryWrapper, type QueryWrapper } from '../../../../../test/render';
import { spendingKeys } from '../../api/spending-keys';
import { invalidateConnections } from './invalidate-connections';
import { getSyncRequestedAt } from '../lib/sync-polling';
import { useConnectionChecker, type CheckOutcome } from './use-check-connection.mutation';
import { fetchConnectionsList, useConnections } from './use-connections.query';
import { useInstitutions } from './use-institutions.query';
import { useReauthorizeConnection } from './use-reauthorize-connection.mutation';
import { useStartConnection } from './use-start-connection.mutation';
import { useSyncAll } from './use-sync-all.mutation';
import { useSyncConnection } from './use-sync-connection.mutation';

afterEach((): void => {
    vi.useRealTimers();
    onlineManager.setOnline(true);
    tokenStore.set(null);
});

function invalidatedKeys(spy: MockInstance): unknown[] {
    return spy.mock.calls.map((call: unknown[]): unknown => (call[0] as { queryKey?: unknown } | undefined)?.queryKey);
}

describe('hooks de conexão bancária', () => {
    it('useInstitutions carrega a lista de bancos quando habilitado', async () => {
        server.use(http.get('*/spending/connections/institutions', () => HttpResponse.json(canonicalInstitutions())));
        const { wrapper }: QueryWrapper = createQueryWrapper();
        const { result } = renderHook(() => useInstitutions(true), { wrapper });

        await waitFor(() => {
            expect(result.current.isSuccess).toBe(true);
        });

        expect(result.current.data?.institutions).toHaveLength(4);
    });

    it('useStartConnection inicia a conexão e invalida as conexões', async () => {
        const expected: ReturnType<typeof authorizationResponse> = authorizationResponse({
            authorizationUrl: 'https://bank.example/oauth/start'
        });
        server.use(http.post('*/spending/connections', () => HttpResponse.json(expected, { status: 201 })));
        const { client, wrapper }: QueryWrapper = createQueryWrapper();
        const invalidate: MockInstance = vi.spyOn(client, 'invalidateQueries');
        const { result } = renderHook(() => useStartConnection(), { wrapper });

        act(() => {
            result.current.mutate({ connectorId: 612, cpf: '52998224725' });
        });

        await waitFor(() => {
            expect(result.current.isSuccess).toBe(true);
        });

        expect(result.current.data).toEqual(expected);
        expect(invalidatedKeys(invalidate)).toEqual(expect.arrayContaining([spendingKeys.connections()]));
    });

    it('useReauthorizeConnection renova a conexão e invalida as conexões', async () => {
        const expected: ReturnType<typeof authorizationResponse> = authorizationResponse({
            authorizationUrl: 'https://bank.example/oauth/renew'
        });
        server.use(http.post('*/spending/connections/:id/reauthorize', () => HttpResponse.json(expected)));
        const { client, wrapper }: QueryWrapper = createQueryWrapper();
        const invalidate: MockInstance = vi.spyOn(client, 'invalidateQueries');
        const { result } = renderHook(() => useReauthorizeConnection(), { wrapper });

        act(() => {
            result.current.mutate('conn-1');
        });

        await waitFor(() => {
            expect(result.current.isSuccess).toBe(true);
        });

        expect(result.current.data).toEqual(expected);
        expect(invalidatedKeys(invalidate)).toEqual(expect.arrayContaining([spendingKeys.connections()]));
    });

    it('useConnectionChecker invalida gastos quando a conexão chega ativa e sem sincronizar', async () => {
        server.use(
            http.post('*/spending/connections/:id/check', () =>
                HttpResponse.json({ connection: connectionView({ status: 'active', syncing: false }) })
            )
        );
        const { client, wrapper }: QueryWrapper = createQueryWrapper();
        const invalidate: MockInstance = vi.spyOn(client, 'invalidateQueries');
        const { result } = renderHook(() => useConnectionChecker(), { wrapper });

        const outcome: CheckOutcome = await act(async (): Promise<CheckOutcome> => result.current.run('conn-itau'));

        expect(outcome.skipped).toBe(false);
        expect(invalidatedKeys(invalidate)).toEqual(
            expect.arrayContaining([spendingKeys.connections(), spendingKeys.transactionLists(), spendingKeys.accounts()])
        );
    });

    it('propaga ApiError quando iniciar falha', async () => {
        server.use(
            http.post('*/spending/connections', () =>
                HttpResponse.json(
                    { type: 'connections.invalid_cpf', title: 'InvalidCpfError', status: 400, detail: 'invalid', requestId: null },
                    { status: 400 }
                )
            )
        );
        const { wrapper }: QueryWrapper = createQueryWrapper();
        const { result } = renderHook(() => useStartConnection(), { wrapper });

        act(() => {
            result.current.mutate({ connectorId: 612, cpf: '11111111111' });
        });

        await waitFor(() => {
            expect(result.current.isError).toBe(true);
        });

        expect(result.current.error).toBeInstanceOf(ApiError);
        expect(result.current.error instanceof ApiError ? result.current.error.problem.type : null).toBe('connections.invalid_cpf');
    });

    it('useStartConnection invalida as conexões quando iniciar falha com 503', async () => {
        server.use(
            http.post('*/spending/connections', () =>
                HttpResponse.json(
                    {
                        type: 'connections.provider_unavailable',
                        title: 'ProviderUnavailable',
                        status: 503,
                        detail: 'down',
                        requestId: null
                    },
                    { status: 503 }
                )
            )
        );
        const { client, wrapper }: QueryWrapper = createQueryWrapper();
        const invalidate: MockInstance = vi.spyOn(client, 'invalidateQueries');
        const { result } = renderHook(() => useStartConnection(), { wrapper });

        act(() => {
            result.current.mutate({ connectorId: 612, cpf: '52998224725' });
        });

        await waitFor(() => {
            expect(result.current.isError).toBe(true);
        });

        expect(invalidatedKeys(invalidate)).toEqual(expect.arrayContaining([spendingKeys.connections()]));
    });

    it('sem rede useStartConnection falha na hora sem guardar CPF no cache nem reenviar ao reconectar', async () => {
        let requests: number = 0;
        server.use(
            http.post('*/spending/connections', () => {
                requests += 1;
                return HttpResponse.json(authorizationResponse(), { status: 201 });
            })
        );
        onlineManager.setOnline(false);
        const { client, wrapper }: QueryWrapper = createQueryWrapper();
        const { result } = renderHook(() => useStartConnection(), { wrapper });

        act(() => {
            result.current.mutate({ connectorId: 612, cpf: '52998224725' });
        });

        await waitFor(() => {
            expect(result.current.isError).toBe(true);
        });

        expect(client.getMutationCache().getAll()).toHaveLength(0);
        expect(JSON.stringify(client.getMutationCache().getAll())).not.toContain('52998224725');
        expect(requests).toBe(0);

        act(() => {
            onlineManager.setOnline(true);
        });
        await new Promise<void>((resolve: () => void): void => {
            setTimeout(resolve, 20);
        });
        expect(requests).toBe(0);
    });

    it('invalidar conexões não refaz a lista de bancos disponíveis', async () => {
        let institutionGets: number = 0;
        server.use(
            http.get('*/spending/connections/institutions', () => {
                institutionGets += 1;
                return HttpResponse.json(canonicalInstitutions());
            })
        );
        const { client, wrapper }: QueryWrapper = createQueryWrapper();
        const { result } = renderHook(() => useInstitutions(true), { wrapper });

        await waitFor(() => {
            expect(result.current.isSuccess).toBe(true);
        });
        expect(institutionGets).toBe(1);

        await act(async () => {
            await invalidateConnections(client);
        });

        expect(institutionGets).toBe(1);
    });

    it('sem rede useReauthorizeConnection falha na hora sem guardar no cache nem reenviar ao reconectar', async () => {
        let requests: number = 0;
        server.use(
            http.post('*/spending/connections/:id/reauthorize', () => {
                requests += 1;
                return HttpResponse.json(authorizationResponse());
            })
        );
        onlineManager.setOnline(false);
        const { client, wrapper }: QueryWrapper = createQueryWrapper();
        const { result } = renderHook(() => useReauthorizeConnection(), { wrapper });

        act(() => {
            result.current.mutate('conn-1');
        });

        await waitFor(() => {
            expect(result.current.isError).toBe(true);
        });

        expect(client.getMutationCache().getAll()).toHaveLength(0);
        expect(requests).toBe(0);

        act(() => {
            onlineManager.setOnline(true);
        });
        await new Promise<void>((resolve: () => void): void => {
            setTimeout(resolve, 20);
        });
        expect(requests).toBe(0);
    });

    it('fetchConnectionsList não grava no cache se a sessão mudou enquanto a resposta chegava', async () => {
        const deferred: { resolve: (() => void) | null } = { resolve: null };
        server.use(
            http.get('*/spending/connections', async () => {
                await new Promise<void>((resolve: () => void): void => {
                    deferred.resolve = resolve;
                });
                return HttpResponse.json({
                    credentials: notConfiguredCredentials(),
                    connections: [connectionView({ id: 'conn-conta-a', connectorName: 'Itaú Conta A' })]
                });
            })
        );
        tokenStore.set('token-conta-a');
        const { client }: QueryWrapper = createQueryWrapper();
        const pending: Promise<unknown> = fetchConnectionsList(client);

        await waitFor(() => {
            expect(deferred.resolve).not.toBeNull();
        });
        tokenStore.set(null);
        client.removeQueries();
        tokenStore.set('token-conta-b');

        deferred.resolve?.();
        await pending;

        expect(client.getQueryData(spendingKeys.connections())).toBeUndefined();
    });

    it('401 seguido de renovação do token e nova tentativa atualiza a lista de conexões', async () => {
        let checks: number = 0;
        const syncing: ConnectionView = connectionView({ id: 'conn-refresh', status: 'active', syncing: true, lastSuccessAt: null });
        server.use(
            http.post('*/auth/refresh', () => HttpResponse.json({ accessToken: 'token-renovado' })),
            http.post('*/spending/connections/:id/check', () => {
                checks += 1;
                if (checks === 1) {
                    return HttpResponse.json({ type: 'unauthorized', status: 401 }, { status: 401 });
                }
                return HttpResponse.json({ connection: syncing });
            })
        );
        tokenStore.set('token-inicial');
        const { client, wrapper }: QueryWrapper = createQueryWrapper();
        const invalidate: MockInstance = vi.spyOn(client, 'invalidateQueries');
        const { result } = renderHook(() => useConnectionChecker(), { wrapper });

        const outcome: CheckOutcome = await act(async (): Promise<CheckOutcome> => result.current.run('conn-refresh'));

        expect(checks).toBe(2);
        expect(outcome.skipped).toBe(false);
        expect(tokenStore.get()).toBe('token-renovado');
        expect(invalidatedKeys(invalidate)).toEqual(expect.arrayContaining([spendingKeys.connections()]));
    });

    it('useConnections agenda consultas quando abre com dados recentes sincronizando no cache', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        let gets: number = 0;
        const syncing: ConnectionView = connectionView({ id: 'conn-sync', syncing: true, lastSuccessAt: null });
        const ready: ConnectionView = connectionView({ id: 'conn-sync', syncing: false });
        server.use(
            http.get('*/spending/connections', () => {
                gets += 1;
                return HttpResponse.json({ credentials: notConfiguredCredentials(), connections: [ready] });
            })
        );
        const { client, wrapper }: QueryWrapper = createQueryWrapper();
        client.setDefaultOptions({ queries: { retry: false, staleTime: 60_000 } });
        client.setQueryData(spendingKeys.connections(), { credentials: notConfiguredCredentials(), connections: [syncing] });

        const { result } = renderHook(() => useConnections(), { wrapper });
        expect(gets).toBe(0);

        await act(async (): Promise<void> => {
            await vi.advanceTimersByTimeAsync(3500);
        });

        await waitFor(() => {
            expect(gets).toBeGreaterThan(0);
        });
        expect(result.current.query.data?.connections[0]?.syncing).toBe(false);
    });

    it('troca de conta no meio de sincronizar não abre janela na sessão nova, mas renovação 401 continua marcando', async () => {
        const deferredOne: { resolve: (() => void) | null } = { resolve: null };
        const deferredAll: { resolve: (() => void) | null } = { resolve: null };
        let refreshAttempt: number = 0;
        server.use(
            http.post('*/spending/connections/:id/sync', async ({ params }) => {
                if (params['id'] === 'conn-switch') {
                    await new Promise<void>((resolve: () => void): void => {
                        deferredOne.resolve = resolve;
                    });
                    return HttpResponse.json({ queued: true });
                }
                refreshAttempt += 1;
                if (refreshAttempt === 1) {
                    return HttpResponse.json({ type: 'unauthorized', status: 401 }, { status: 401 });
                }
                return HttpResponse.json({ queued: true });
            }),
            http.post('*/spending/connections/sync', async () => {
                await new Promise<void>((resolve: () => void): void => {
                    deferredAll.resolve = resolve;
                });
                return HttpResponse.json({ queued: 2 });
            }),
            http.post('*/auth/refresh', () => HttpResponse.json({ accessToken: 'token-renovado' }))
        );
        tokenStore.set('token-conta-a');
        const { client, wrapper }: QueryWrapper = createQueryWrapper();
        const { result: one } = renderHook(() => useSyncConnection(), { wrapper });
        const { result: all } = renderHook(() => useSyncAll(), { wrapper });

        const p1: Promise<{ queued: boolean }> = one.current.mutateAsync('conn-switch');
        const p2: Promise<{ queued: number }> = all.current.mutateAsync(undefined);
        await waitFor(() => {
            expect(deferredOne.resolve).not.toBeNull();
            expect(deferredAll.resolve).not.toBeNull();
        });

        tokenStore.set(null);
        client.removeQueries();
        tokenStore.set('token-conta-b');

        deferredOne.resolve?.();
        deferredAll.resolve?.();
        await Promise.all([p1, p2]);
        expect(getSyncRequestedAt(client)).toBeNull();

        await act(async (): Promise<void> => {
            await one.current.mutateAsync('conn-refresh');
        });
        expect(refreshAttempt).toBe(2);
        expect(getSyncRequestedAt(client)).not.toBeNull();
    });
});
