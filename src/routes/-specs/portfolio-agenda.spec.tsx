import { describe, expect, it } from 'vitest';
import { waitFor } from '@testing-library/react';
import { renderRouterAt } from '../../../test/router';
import type { AnyRouter } from '@tanstack/react-router';

describe('agenda da carteira (aposentada)', () => {
    it('o link antigo leva para o patrimônio e mantém o titular', async () => {
        const router: AnyRouter = renderRouterAt('/portfolio/agenda?holder=3f0c1f4e-1b2a-4c3d-8e9f-0a1b2c3d4e5f', { signedIn: true });
        await waitFor((): void => {
            expect(router.state.location.pathname).toBe('/net-worth');
        });
        expect(router.state.location.search).toMatchObject({ holder: '3f0c1f4e-1b2a-4c3d-8e9f-0a1b2c3d4e5f' });
    });
});
