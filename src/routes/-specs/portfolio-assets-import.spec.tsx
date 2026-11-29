import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { screen, waitFor, within } from '@testing-library/react';
import type { AnyRouter } from '@tanstack/react-router';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { mockHoldingsApi } from '../../../test/helpers/holdings-api';
import { sessionIdentity } from '../../../test/fixtures/auth';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

const PATH: string = '/portfolio/assets';

describe('/portfolio/assets: importar operações', () => {
    it('dono vê o botão e abre o passo do relatório, com o histórico vazio', async () => {
        mockHoldingsApi();
        const user: UserEvent = userEvent.setup();
        renderRouterAt(PATH, { signedIn: true });

        await user.click(await screen.findByRole('button', { name: 'Importar operações' }));

        expect(await screen.findByRole('dialog', { name: 'Importar operações' })).toBeInTheDocument();
        expect(screen.getByLabelText('Arquivo')).toBeInTheDocument();
        expect(await screen.findByText('Você ainda não importou nenhum relatório.')).toBeInTheDocument();
    });

    it('o link com import=true abre o envio direto e fechar limpa o parâmetro', async () => {
        mockHoldingsApi();
        const user: UserEvent = userEvent.setup();
        const router: AnyRouter = renderRouterAt(`${PATH}?import=true`, { signedIn: true });

        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Importar operações' });
        await user.click(within(dialog).getAllByRole('button', { name: /Fechar|Cancelar/ })[0] as HTMLElement);

        await waitFor(() => {
            expect(screen.queryByRole('dialog', { name: 'Importar operações' })).not.toBeInTheDocument();
        });
        expect(router.state.location.search).toEqual({});
    });

    it('quem só lê não vê o botão', async () => {
        renderRouterAt(PATH, { signedIn: true });
        server.use(http.get('*/auth/me', () => HttpResponse.json(sessionIdentity({ role: 'viewer' }))));

        expect(await screen.findByText('Nenhum ativo cadastrado')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Importar operações' })).not.toBeInTheDocument();
    });

    it('editor também importa', async () => {
        mockHoldingsApi();
        renderRouterAt(PATH, { signedIn: true });
        server.use(http.get('*/auth/me', () => HttpResponse.json(sessionIdentity({ role: 'editor' }))));

        expect(await screen.findByRole('button', { name: 'Importar operações' })).toBeInTheDocument();
    });
});
