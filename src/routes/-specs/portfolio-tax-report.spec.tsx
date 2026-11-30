import { describe, expect, it } from 'vitest';
import { waitFor } from '@testing-library/react';
import type { AnyRouter } from '@tanstack/react-router';
import { renderRouterAt } from '../../../test/router';

describe('/portfolio/tax-report: saiu do app', () => {
    it('leva para o Patrimônio no lugar da tela antiga', async () => {
        const router: AnyRouter = renderRouterAt('/portfolio/tax-report?year=2025', { signedIn: true });

        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/net-worth');
        });
        expect(router.state.location.search).toEqual({});
    });

    it('mantém o titular escolhido', async () => {
        const router: AnyRouter = renderRouterAt('/portfolio/tax-report?holder=2b1f7a7e-5c1d-4c3e-9a2b-1f0e8d7c6b5a', { signedIn: true });

        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/net-worth');
        });
        expect(router.state.location.search).toEqual({ holder: '2b1f7a7e-5c1d-4c3e-9a2b-1f0e8d7c6b5a' });
    });
});
