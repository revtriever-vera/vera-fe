import { afterEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { onlineManager } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { ApiError } from '@/shared/lib/api/api-error';
import { authorizationResponse, canonicalInstitutions, connectionView } from '../../../../../test/fixtures/spending';
import { server } from '../../../../../test/msw/server';
import { createQueryWrapper, type QueryWrapper } from '../../../../../test/render';
import { spendingKeys } from '../../api/spending-keys';
import { invalidateConnections } from './invalidate-connections';
import { useCheckConnection } from './use-check-connection.mutation';
import { useInstitutions } from './use-institutions.query';
import { useReauthorizeConnection } from './use-reauthorize-connection.mutation';
import { useStartConnection } from './use-start-connection.mutation';

afterEach((): void => {
    onlineManager.setOnline(true);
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

    it('useCheckConnection invalida gastos quando a conexão chega ativa e sem sincronizar', async () => {
        server.use(
            http.post('*/spending/connections/:id/check', () =>
                HttpResponse.json({ connection: connectionView({ status: 'active', syncing: false }) })
            )
        );
        const { client, wrapper }: QueryWrapper = createQueryWrapper();
        const invalidate: MockInstance = vi.spyOn(client, 'invalidateQueries');
        const { result } = renderHook(() => useCheckConnection(), { wrapper });

        act(() => {
            result.current.mutate('conn-itau');
        });

        await waitFor(() => {
            expect(result.current.isSuccess).toBe(true);
        });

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
        await new Promise((resolve: (value: void) => void): void => {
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
});
