import { describe, expect, it, vi, type MockInstance } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { problem } from '../../../../../test/fixtures/auth';
import { server } from '../../../../../test/msw/server';
import { createQueryWrapper, type QueryWrapper } from '../../../../../test/render';
import { spendingKeys } from '../../api/spending-keys';
import { useDeleteTransaction } from './use-delete-transaction.mutation';

function invalidatedKeys(spy: MockInstance): unknown[] {
    return spy.mock.calls.map((call: unknown[]): unknown => (call[0] as { queryKey?: unknown }).queryKey);
}

describe('useDeleteTransaction', () => {
    it('chama o DELETE e invalida a lista, o resumo e a contagem de sem categoria', async () => {
        const ids: string[] = [];
        server.use(
            http.delete('*/spending/transactions/:id', ({ params }) => {
                ids.push(String(params['id']));
                return new HttpResponse(null, { status: 204 });
            })
        );
        const { client, wrapper }: QueryWrapper = createQueryWrapper();
        const invalidate: MockInstance = vi.spyOn(client, 'invalidateQueries');
        const { result } = renderHook(() => useDeleteTransaction(), { wrapper });

        act(() => {
            result.current.mutate('tx-manual');
        });

        await waitFor(() => {
            expect(result.current.isSuccess).toBe(true);
        });
        expect(ids).toEqual(['tx-manual']);
        expect(invalidatedKeys(invalidate)).toEqual(
            expect.arrayContaining([spendingKeys.transactionLists(), spendingKeys.summaries(), spendingKeys.uncategorizedCount()])
        );
    });

    it('um 409 vira erro e não invalida nada', async () => {
        server.use(
            http.delete('*/spending/transactions/:id', () =>
                HttpResponse.json(problem('transactions.transaction_not_manual', 409), { status: 409 })
            )
        );
        const { client, wrapper }: QueryWrapper = createQueryWrapper();
        const invalidate: MockInstance = vi.spyOn(client, 'invalidateQueries');
        const { result } = renderHook(() => useDeleteTransaction(), { wrapper });

        act(() => {
            result.current.mutate('tx-bank');
        });

        await waitFor(() => {
            expect(result.current.isError).toBe(true);
        });
        expect(result.current.error?.problem.type).toBe('transactions.transaction_not_manual');
        expect(invalidate).not.toHaveBeenCalled();
    });
});
