import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { screen } from '@testing-library/react';
import { sessionIdentity } from '../../../test/fixtures/auth';
import { apartment, mortgage, netWorthItem, overviewWith } from '../../../test/fixtures/net-worth';
import { installOverviewApi } from '../../../test/helpers/overview-api';
import { signedInHandlers } from '../../../test/msw/handlers/auth.handlers';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

async function openOverview(path: string = '/portfolio', signedIn: boolean = true): Promise<void> {
    renderRouterAt(path, signedIn ? { signedIn } : {});
    await screen.findByText('R$ 1.773.100,40');
}

function serveNetWorth(body: ReturnType<typeof overviewWith>, seen: (string | null)[] = []): void {
    server.use(
        http.get('*/net-worth', ({ request }: { readonly request: Request }): Response => {
            seen.push(new URL(request.url).searchParams.get('holder'));
            return HttpResponse.json(body);
        })
    );
}

describe('visão geral: carteira e patrimônio líquido', () => {
    it('chama o número de total investido, no título da carteira', async () => {
        installOverviewApi();
        await openOverview();

        expect(screen.getByRole('heading', { name: 'Sua carteira' })).toBeInTheDocument();
        expect(screen.getByText('Total investido')).toBeInTheDocument();
        expect(screen.queryByText('Patrimônio total')).not.toBeInTheDocument();
    });

    it('sem bens nem dívidas, convida a informar e leva à página Patrimônio', async () => {
        installOverviewApi();
        serveNetWorth(overviewWith([netWorthItem({ endedOn: '2026-11-01' })]));
        await openOverview();

        expect(await screen.findByText('Imóvel, carro, FGTS e dívidas ainda não entram nesta conta.')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Informar bens e dívidas' })).toHaveAttribute('href', '/net-worth');
    });

    it('com itens, mostra o patrimônio líquido da API com o filtro de pessoa da tela', async () => {
        const seen: (string | null)[] = [];
        installOverviewApi();
        serveNetWorth(overviewWith([apartment(), mortgage()]), seen);
        await openOverview('/portfolio?holder=all');

        expect(await screen.findByText('Patrimônio líquido: R$ 190.000,00')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Ver o patrimônio líquido' })).toHaveAttribute('href', '/net-worth');
        expect(seen).toContain('all');
        expect(screen.queryByText(/ainda não entram nesta conta/)).not.toBeInTheDocument();
    });

    it('quem só lê vê o convite com o link para ver a página', async () => {
        installOverviewApi();
        server.use(
            http.get('*/auth/me', (): Response => HttpResponse.json(sessionIdentity({ role: 'viewer' }))),
            ...signedInHandlers()
        );
        await openOverview('/portfolio', false);

        expect(await screen.findByRole('link', { name: 'Ver o patrimônio líquido' })).toHaveAttribute('href', '/net-worth');
        expect(screen.queryByRole('link', { name: 'Informar bens e dívidas' })).not.toBeInTheDocument();
    });

    it('se o patrimônio falhar, a linha some e o resto da tela segue igual', async () => {
        installOverviewApi();
        server.use(
            http.get('*/net-worth', (): Response =>
                HttpResponse.json({ type: 'not_found', title: 'x', status: 404, detail: 'x', requestId: null }, { status: 404 })
            )
        );
        await openOverview();

        expect(screen.getByText('Total investido')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Ver a evolução' })).toBeInTheDocument();
        expect(screen.queryByText(/ainda não entram nesta conta/)).not.toBeInTheDocument();
        expect(screen.queryByText(/Patrimônio líquido/)).not.toBeInTheDocument();
    });
});
