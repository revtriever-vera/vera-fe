import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { screen, waitFor } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { AnyRouter } from '@tanstack/react-router';
import { rangeFromMonth } from '@/features/portfolio/evolution/lib/evolution-range';
import type { Evolution } from '@/features/portfolio/evolution/types';
import { sessionIdentity } from '../../../test/fixtures/auth';
import { buildingEvolution, readyEvolution } from '../../../test/fixtures/evolution';
import { signedInHandlers } from '../../../test/msw/handlers/auth.handlers';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

const PERIOD: string = 'Na carteira, no período: R$ 6.000,00 vieram de aportes e R$ 10.000,00 de valorização, proventos incluídos.';

function serve(...responses: readonly Evolution[]): (string | null)[] {
    const asked: (string | null)[] = [];
    server.use(
        http.get('*/portfolio/evolution', ({ request }): Response => {
            asked.push(new URL(request.url).searchParams.get('from'));
            return HttpResponse.json(responses[Math.min(asked.length, responses.length) - 1]);
        })
    );
    return asked;
}

async function openByClass(path: string = '/net-worth'): Promise<UserEvent> {
    renderRouterAt(path, { signedIn: true });
    const user: UserEvent = userEvent.setup();
    await user.click(await screen.findByRole('radio', { name: 'Por classe' }));
    return user;
}

describe('Evolução dentro do Patrimônio', () => {
    it('/portfolio/evolution leva ao bloco Evolução do Patrimônio com o período e o titular', async () => {
        serve(readyEvolution());
        const router: AnyRouter = renderRouterAt('/portfolio/evolution?range=1y&holder=all', { signedIn: true });

        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/net-worth');
        });
        expect(router.state.location.search).toEqual({ holder: 'all', range: '1y' });
        expect(router.state.location.hash).toBe('evolucao');
        expect(await screen.findByRole('radio', { name: '1 ano', checked: true })).toBeInTheDocument();
    });

    it('abre no patrimônio, com a linha de aportes e valorização da carteira no período', async () => {
        const asked: (string | null)[] = serve(readyEvolution());
        renderRouterAt('/net-worth', { signedIn: true });

        expect(await screen.findByText(PERIOD)).toBeInTheDocument();
        expect(asked[0]).toBeNull();
        expect(screen.getByRole('radio', { name: 'Patrimônio líquido', checked: true })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: 'Desde o início', checked: true })).toBeInTheDocument();
    });

    it('Por classe mostra só a área por classe, sem ranking nem o gráfico de aportes', async () => {
        serve(readyEvolution());
        await openByClass();

        expect(await screen.findByRole('heading', { name: 'Por classe' })).toBeInTheDocument();
        expect(screen.getByText(PERIOD)).toBeInTheDocument();
        expect(screen.getByRole('table', { name: 'Valor de cada classe em cada data' })).toBeInTheDocument();
        expect(screen.getByText('Exterior e cripto ainda não entram no histórico.')).toBeInTheDocument();
        expect(screen.queryByRole('heading', { name: 'Classes que mais e menos cresceram' })).not.toBeInTheDocument();
        expect(screen.queryByRole('heading', { name: 'Aportes e valorização' })).not.toBeInTheDocument();
    });

    it('a área alterna entre valor e participação', async () => {
        serve(readyEvolution());
        const user: UserEvent = await openByClass();
        await screen.findByRole('heading', { name: 'Por classe' });

        expect(screen.queryByText('100%')).not.toBeInTheDocument();
        await user.click(screen.getByRole('radio', { name: '%' }));
        expect(screen.getByText('100%')).toBeInTheDocument();
    });

    it('trocar o período pede a janela nova pelo from', async () => {
        const asked: (string | null)[] = serve(readyEvolution());
        renderRouterAt('/net-worth', { signedIn: true });
        await screen.findByText(PERIOD);

        await userEvent.setup().click(screen.getByRole('radio', { name: '6 meses' }));

        expect(await screen.findByRole('radio', { name: '6 meses', checked: true })).toBeInTheDocument();
        await waitFor(() => {
            expect(asked.at(-1)).toBe(rangeFromMonth('6m', new Date()));
        });
    });
});

describe('Evolução dentro do Patrimônio: estados', () => {
    it('enquanto monta, mostra o total de aportes e passa sozinha para a linha do período', async () => {
        serve(buildingEvolution(), readyEvolution());
        renderRouterAt('/net-worth', { signedIn: true });

        expect(await screen.findByText('Montando sua evolução a partir das suas operações…')).toBeInTheDocument();
        expect(screen.getByText('Desde novembro de 2019, você aportou R$ 90.000,00.')).toBeInTheDocument();
        expect(await screen.findByText(PERIOD, undefined, { timeout: 8000 })).toBeInTheDocument();
    });

    it('sem nada, Por classe convida a importar a B3', async () => {
        await openByClass();

        expect(await screen.findByText('Sua evolução começa nas suas operações')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Importar operações' })).toBeInTheDocument();
    });

    it('a falha em Por classe mostra o erro e deixa tentar de novo', async () => {
        server.use(
            http.get('*/portfolio/evolution', (): Response =>
                HttpResponse.json({ type: 'internal', title: 'Error', status: 500, detail: 'boom', requestId: 'r-1' }, { status: 500 })
            )
        );
        await openByClass();

        expect(await screen.findByText('Não foi possível carregar a evolução.', undefined, { timeout: 8000 })).toBeInTheDocument();
        expect(screen.getAllByRole('button', { name: 'Tentar de novo' }).length).toBeGreaterThan(0);
    });

    it('sem o módulo Investimentos, mostra só o patrimônio, sem a troca de visão', async () => {
        server.use(
            http.get('*/auth/me', (): Response => HttpResponse.json(sessionIdentity({ modules: { portfolio: false, spending: true } }))),
            ...signedInHandlers()
        );
        renderRouterAt('/net-worth');

        expect(await screen.findByRole('heading', { name: 'Evolução' })).toBeInTheDocument();
        expect(screen.queryByRole('radio', { name: 'Por classe' })).not.toBeInTheDocument();
        expect(screen.queryByRole('region', { name: 'Sua carteira × meta' })).not.toBeInTheDocument();
    });

    it('sem nada, quem só lê vê o convite sem o botão de importar', async () => {
        server.use(
            http.get('*/auth/me', (): Response => HttpResponse.json(sessionIdentity({ role: 'viewer' }))),
            ...signedInHandlers()
        );
        renderRouterAt('/net-worth');
        await userEvent.setup().click(await screen.findByRole('radio', { name: 'Por classe' }));

        expect(
            await screen.findByText('Quando alguém que edita a carteira importar as operações da B3, a evolução aparece aqui.')
        ).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Importar operações' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Adicionar' })).not.toBeInTheDocument();
    });
});
