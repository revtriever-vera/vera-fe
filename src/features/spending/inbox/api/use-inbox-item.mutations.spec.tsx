import { describe, expect, it, vi, type MockInstance } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { confirmResult } from '../../../../../test/fixtures/spending-inbox';
import { server } from '../../../../../test/msw/server';
import { createQueryWrapper, type QueryWrapper } from '../../../../../test/render';
import { spendingKeys } from '../../api/spending-keys';
import { inboxKeys } from './inbox-keys';
import { useConfirmInboxItem, useDiscardInboxItem } from './use-inbox-item.mutations';

function invalidatedKeys(spy: MockInstance): unknown[] {
    return spy.mock.calls.map((call: unknown[]) => (call[0] as { queryKey: unknown }).queryKey);
}

describe('mutações do que chegou por e-mail', () => {
    it('salvar invalida o resumo do mês, as transações, a lista e a contagem', async () => {
        server.use(http.post('*/spending/inbox/items/:id/confirm', () => HttpResponse.json(confirmResult())));
        const { client, wrapper }: QueryWrapper = createQueryWrapper();
        const invalidate: MockInstance = vi.spyOn(client, 'invalidateQueries');
        const { result } = renderHook(() => useConfirmInboxItem(), { wrapper });

        act(() => {
            result.current.mutate({ id: 'item-1', body: { accountId: 'acc-1' } });
        });

        await waitFor(() => {
            expect(result.current.isSuccess).toBe(true);
        });
        expect(invalidatedKeys(invalidate)).toEqual(
            expect.arrayContaining([spendingKeys.summaries(), spendingKeys.transactionLists(), inboxKeys.items(), inboxKeys.pendingCount()])
        );
    });

    it('descartar invalida a lista e a contagem mesmo quando falha', async () => {
        server.use(
            http.delete('*/spending/inbox/items/:id', () =>
                HttpResponse.json({ type: 'inbox.item_not_found', title: 'x', status: 404, detail: 'x', requestId: null }, { status: 404 })
            )
        );
        const { client, wrapper }: QueryWrapper = createQueryWrapper();
        const invalidate: MockInstance = vi.spyOn(client, 'invalidateQueries');
        const { result } = renderHook(() => useDiscardInboxItem(), { wrapper });

        act(() => {
            result.current.mutate('item-1');
        });

        await waitFor(() => {
            expect(result.current.isError).toBe(true);
        });
        expect(invalidatedKeys(invalidate)).toEqual(expect.arrayContaining([inboxKeys.items(), inboxKeys.pendingCount()]));
    });
});
