import { describe, expect, it } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { emptySummary } from '../../../../../test/fixtures/spending';
import { server } from '../../../../../test/msw/server';
import { createQueryWrapper, type QueryWrapper } from '../../../../../test/render';
import { useSurplusSummary } from './use-surplus-summary.query';

describe('useSurplusSummary', () => {
    it('envia includeSurplus=true sem mês quando nenhum mês é informado', async () => {
        const urls: string[] = [];
        server.use(
            http.get('*/spending/summary', ({ request }) => {
                urls.push(request.url);
                return HttpResponse.json(emptySummary('2026-12'));
            })
        );
        const { wrapper }: QueryWrapper = createQueryWrapper();
        const { result } = renderHook(() => useSurplusSummary(undefined), { wrapper });

        await waitFor(() => {
            expect(result.current.isSuccess).toBe(true);
        });
        const params: URLSearchParams = new URL(urls[0] ?? '').searchParams;
        expect(params.get('includeSurplus')).toBe('true');
        expect(params.get('month')).toBeNull();
    });

    it('envia month e includeSurplus=true quando o mês é escolhido', async () => {
        const urls: string[] = [];
        server.use(
            http.get('*/spending/summary', ({ request }) => {
                urls.push(request.url);
                return HttpResponse.json(emptySummary('2026-12'));
            })
        );
        const { wrapper }: QueryWrapper = createQueryWrapper();
        const { result } = renderHook(() => useSurplusSummary('2026-12'), { wrapper });

        await waitFor(() => {
            expect(result.current.isSuccess).toBe(true);
        });
        const params: URLSearchParams = new URL(urls[0] ?? '').searchParams;
        expect(params.get('includeSurplus')).toBe('true');
        expect(params.get('month')).toBe('2026-12');
    });
});
