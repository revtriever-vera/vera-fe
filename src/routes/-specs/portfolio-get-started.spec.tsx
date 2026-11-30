import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { AnyRouter } from '@tanstack/react-router';
import { holding } from '../../../test/fixtures/portfolio';
import { mockWalletApi } from '../../../test/helpers/wallet-api';
import { renderRouterAt } from '../../../test/router';

describe('/portfolio/get-started', () => {
    it('vazia: mostra a etapa e o rodapé Pular por enquanto, que leva à visão geral', async () => {
        mockWalletApi([]);
        const user: UserEvent = userEvent.setup();
        const router: AnyRouter = renderRouterAt('/portfolio/get-started', { signedIn: true });

        expect(await screen.findByRole('heading', { name: 'Cadastre seus investimentos' })).toBeInTheDocument();
        expect(await screen.findByRole('heading', { name: 'Sua carteira (0)' })).toBeInTheDocument();
        await user.click(screen.getByRole('link', { name: 'Pular por enquanto' }));

        expect(router.state.location.pathname).toBe('/net-worth');
        expect(await screen.findByRole('navigation', { name: 'Navegação principal' })).toBeInTheDocument();
    });

    it('com ativos: o rodapé vira Ver minha visão geral', async () => {
        mockWalletApi([holding()]);
        renderRouterAt('/portfolio/get-started', { signedIn: true });

        expect(await screen.findByRole('link', { name: 'Ver minha visão geral' })).toHaveAttribute('href', '/portfolio');
        expect(screen.queryByRole('link', { name: 'Pular por enquanto' })).toBeNull();
    });
});
