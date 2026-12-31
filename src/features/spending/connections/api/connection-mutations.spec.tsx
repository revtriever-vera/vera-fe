import { describe, expect, it, vi, type MockInstance } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { ApiError } from '@/shared/lib/api/api-error';
import { authorizationResponse, canonicalInstitutions, connectionView } from '../../../../../test/fixtures/spending';
import { server } from '../../../../../test/msw/server';
import { createQueryWrapper, type QueryWrapper } from '../../../../../test/render';
import { spendingKeys } from '../../api/spending-keys';
import { useCheckConnection } from './use-check-connection.mutation';
import { useInstitutions } from './use-institutions.query';
import { useReauthorizeConnection } from './use-reauthorize-connection.mutation';
import { useStartConnection } from './use-start-connection.mutation';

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
        expect(result.current.error?.problem.type).toBe('connections.invalid_cpf');
    });
});
