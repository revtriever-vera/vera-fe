import { describe, expect, it, vi, type MockInstance } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from '../../../../../test/msw/server';
import { createQueryWrapper, type QueryWrapper } from '../../../../../test/render';
import { spendingKeys } from '../../api/spending-keys';
import type { CoverageChangeBody } from '../../types';
import { useConfirmCoverage } from './use-confirm-coverage.mutation';

describe('useConfirmCoverage', () => {
    it('envia PUT /spending/summary/coverage e invalida resumos', async () => {
        const payloads: CoverageChangeBody[] = [];
        server.use(
            http.put('*/spending/summary/coverage', async ({ request }) => {
                const body: CoverageChangeBody = (await request.json()) as CoverageChangeBody;
                payloads.push(body);
                return HttpResponse.json({
                    month: body.month,
                    confirmed: body.confirmed,
                    revision: 'rev-2',
                    previousConfirmed: !body.confirmed,
                    outcome: 'changed'
                });
            })
        );
        const { client, wrapper }: QueryWrapper = createQueryWrapper();
        const invalidate: MockInstance = vi.spyOn(client, 'invalidateQueries');
        const { result } = renderHook(() => useConfirmCoverage(), { wrapper });

        act(() => {
            result.current.mutate({ month: '2026-12', confirmed: true, expectedRevision: null });
        });

        await waitFor(() => {
            expect(result.current.isSuccess).toBe(true);
        });
        expect(payloads).toEqual([{ month: '2026-12', confirmed: true, expectedRevision: null }]);
        expect(result.current.data?.revision).toBe('rev-2');
        expect(invalidate).toHaveBeenCalledWith({ queryKey: spendingKeys.summaries() });
    });
});
