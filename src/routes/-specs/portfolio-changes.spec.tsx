import { describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import type { AnyRouter } from '@tanstack/react-router';
import { renderRouterAt } from '../../../test/router';

const HOLDER: string = '3f0c8f0e-6a3e-4c55-9a0f-2b6f1d7c8e91';

describe('rota /portfolio/changes', () => {
    it('leva ao feed de Aprender em Seus ativos, com o titular e sem o período', async () => {
        const router: AnyRouter = renderRouterAt(`/portfolio/changes?holder=${HOLDER}&days=30`, { signedIn: true });

        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/learn');
        });
        expect(router.state.location.search).toEqual({ filter: 'assets', holder: HOLDER });
        expect(await screen.findByRole('button', { name: 'Seus ativos' })).toHaveAttribute('aria-pressed', 'true');
    });

    it('sem titular vai só com o filtro', async () => {
        const router: AnyRouter = renderRouterAt('/portfolio/changes', { signedIn: true });

        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/learn');
        });
        expect(router.state.location.search).toEqual({ filter: 'assets' });
    });
});
