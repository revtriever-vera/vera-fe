import { track } from '@/shared/lib/analytics';
import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { AnyRouter } from '@tanstack/react-router';
import type { AssetClassView, ClassesResponse } from '@/features/portfolio/types';
import { emptyPortfolioOverview, installTargetsApi, type TargetsApi } from '../../../test/helpers/targets-api';
import { defaultClasses } from '../../../test/fixtures/portfolio';
import { sessionIdentity } from '../../../test/fixtures/auth';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

const PATH: string = '/portfolio/contribution?amount=10000';
const HOLDER: string = '3f1c2b9e-8a7d-4e6f-9b0a-1c2d3e4f5a6b';

interface Opened {
    readonly api: TargetsApi;
    readonly user: UserEvent;
    readonly router: AnyRouter;
}

function distanceList(): HTMLElement {
    return screen.getByRole('list', { name: 'Distância da meta por classe' });
}

async function openScreen(): Promise<Opened> {
    const api: TargetsApi = installTargetsApi();
    const router: AnyRouter = renderRouterAt(PATH, { signedIn: true });
    await screen.findByRole('list', { name: 'Distância da meta por classe' });
    return { api, user: userEvent.setup(), router };
}

async function openEditing(): Promise<Opened> {
    const opened: Opened = await openScreen();
    await opened.user.click(screen.getByRole('button', { name: 'Editar metas' }));
    await screen.findByRole('textbox', { name: 'Meta de Cripto' });
    return opened;
}

function saveButton(): HTMLElement {
    return screen.getByRole('button', { name: 'Salvar metas' });
}

function zeroedClasses(): ClassesResponse {
    return { data: defaultClasses().data.map((item: AssetClassView): AssetClassView => ({ ...item, targetBps: 0 })) };
}

describe('aportar: a antiga carteira-alvo', () => {
    it('/portfolio/targets leva para Aportar e mantém o titular', async () => {
        installTargetsApi();
        const router: AnyRouter = renderRouterAt(`/portfolio/targets?holder=${HOLDER}`, { signedIn: true });

        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/portfolio/contribution');
        });
        expect(router.state.location.search).toMatchObject({ holder: HOLDER });
        expect(await screen.findByRole('heading', { name: 'Sua meta' })).toBeInTheDocument();
    });

    it('não mostra mais tolerância nem gerenciar classes', async () => {
        await openEditing();

        expect(screen.queryByText(/tolerância/i)).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Gerenciar classes' })).not.toBeInTheDocument();
    });
});

describe('aportar: sua meta', () => {
    it('mostra a meta, a fatia de hoje e a distância, da classe mais longe para a mais perto', async () => {
        await openScreen();

        const rows: HTMLElement[] = within(distanceList()).getAllByRole('listitem');
        expect(rows).toHaveLength(8);
        expect(rows[0]).toHaveTextContent('Cripto');
        expect(rows[0]).toHaveTextContent('11,7% hoje · meta 5%');
        expect(rows[0]).toHaveTextContent(/acima da meta \(\+6,7 pp\)/);
        expect(rows[1]).toHaveTextContent('Renda fixa IPCA+');
        expect(rows[1]).toHaveTextContent(/Faltam R\$\s[\d.]+,\d{2} para a meta \(−4,7 pp\)/);
    });

    it('cada classe leva aos ativos da classe', async () => {
        await openScreen();

        const crypto: HTMLElement = within(distanceList()).getByText('Cripto').closest('a') as HTMLElement;
        expect(crypto).toHaveAttribute('href', '/portfolio/classes/class-cripto');
    });

    it('carteira sem ativos mostra só as metas e manda cadastrar', async () => {
        installTargetsApi({ overview: emptyPortfolioOverview() });
        renderRouterAt(PATH, { signedIn: true });

        expect(await screen.findByText(/Cadastre seus ativos para ver quão longe/)).toBeInTheDocument();
        expect(within(distanceList()).getAllByRole('listitem')[0]).toHaveTextContent('Meta 20%');
    });

    it('mostra o erro de carregamento e tenta de novo', async () => {
        installTargetsApi();
        server.use(
            http.get('*/allocation/classes', () => HttpResponse.json({ title: 'x', detail: 'falhou', status: 500 }, { status: 500 }))
        );
        renderRouterAt(PATH, { signedIn: true });

        expect(await screen.findByText('Não foi possível carregar a sua meta.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
    });

    it('quem só vê a conta não edita as metas', async () => {
        installTargetsApi();
        renderRouterAt(PATH, { signedIn: true });
        server.use(http.get('*/auth/me', (): Response => HttpResponse.json(sessionIdentity({ role: 'viewer' }))));

        expect(await screen.findByText('Só quem edita a conta muda as metas.')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Editar metas' })).not.toBeInTheDocument();
    });

    it('abre em inglês', async () => {
        installTargetsApi();
        renderRouterAt(PATH, { signedIn: true });
        server.use(http.get('*/auth/me', (): Response => HttpResponse.json(sessionIdentity({ locale: 'en' }))));

        expect(await screen.findByRole('heading', { name: 'Your target' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Edit targets' })).toBeInTheDocument();
    });
});

describe('aportar: editar metas', () => {
    it('+ em Cripto estoura o total e − em REITs fecha 100%', async () => {
        const { user } = await openEditing();

        await user.click(screen.getByRole('button', { name: 'Aumentar Cripto' }));

        expect(screen.getByRole('textbox', { name: 'Meta de Cripto' })).toHaveValue('6');
        expect(screen.getByText('Total: 101% (tire 1 pp)')).toBeInTheDocument();
        expect(saveButton()).toBeDisabled();

        await user.click(screen.getByRole('button', { name: 'Diminuir REITs' }));

        expect(screen.getByText('Total: 100%')).toBeInTheDocument();
        expect(saveButton()).toBeEnabled();
    });

    it('salva em bps inteiros e volta para a distância', async () => {
        const { api, user } = await openEditing();

        await user.click(screen.getByRole('button', { name: 'Aumentar Cripto' }));
        const usStocks: HTMLElement = screen.getByRole('textbox', { name: 'Meta de Ações EUA' });
        await user.clear(usStocks);
        await user.type(usStocks, '24,00');
        await user.click(saveButton());

        expect(await screen.findByText('Metas salvas')).toBeInTheDocument();
        const body: { targets: { targetBps: number }[] } = api.requests[0]?.body as { targets: { targetBps: number }[] };
        expect(api.requests[0]).toMatchObject({ method: 'PUT', path: '/allocation/targets/classes' });
        expect(body.targets.map((item: { targetBps: number }): number => item.targetBps)).toEqual([
            2000, 800, 1200, 1500, 700, 2400, 800, 600
        ]);
        expect(track).toHaveBeenCalledWith('portfolio_targets_saved');
        expect(await screen.findByRole('button', { name: 'Editar metas' })).toBeInTheDocument();
    });

    it('422 mantém os valores digitados e mostra a soma recebida', async () => {
        installTargetsApi({ saveFailure: { type: 'allocation.targets_must_sum_100', status: 422, meta: { sumBps: 10100 } } });
        renderRouterAt(PATH, { signedIn: true });
        const user: UserEvent = userEvent.setup();
        await user.click(await screen.findByRole('button', { name: 'Editar metas' }));
        await user.click(await screen.findByRole('button', { name: 'Aumentar Cripto' }));
        await user.click(screen.getByRole('button', { name: 'Diminuir REITs' }));
        await user.click(saveButton());

        const alert: HTMLElement = await screen.findByText('Não foi possível salvar as metas');
        expect(alert.closest('[role="alert"]')).toHaveTextContent('A soma recebida foi 101%.');
        expect(screen.getByRole('textbox', { name: 'Meta de Cripto' })).toHaveValue('6');
    });

    it('cancelar descarta e volta para a distância, sem chamar a API', async () => {
        const { api, user } = await openEditing();

        await user.click(screen.getByRole('button', { name: 'Aumentar Cripto' }));
        await user.click(screen.getByRole('button', { name: 'Cancelar' }));

        expect(await screen.findByRole('button', { name: 'Editar metas' })).toBeInTheDocument();
        expect(screen.queryByRole('textbox', { name: 'Meta de Cripto' })).not.toBeInTheDocument();
        expect(api.requests).toHaveLength(0);
    });

    it('um valor inválido bloqueia o salvamento e mostra o erro da linha', async () => {
        const { user } = await openEditing();

        const crypto: HTMLElement = screen.getByRole('textbox', { name: 'Meta de Cripto' });
        await user.clear(crypto);
        await user.type(crypto, 'abc');

        expect(await screen.findByText('Informe um valor entre 0% e 100%.')).toBeInTheDocument();
        expect(saveButton()).toBeDisabled();
    });

    it('alteração não salva segura a navegação até confirmar', async () => {
        const { user, router } = await openEditing();
        await user.click(screen.getByRole('button', { name: 'Aumentar Cripto' }));

        void router.navigate({ to: '/portfolio/goals' });
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Metas não salvas' });
        await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
        expect(router.state.location.pathname).toBe('/portfolio/contribution');
        expect(screen.getByRole('textbox', { name: 'Meta de Cripto' })).toHaveValue('6');
    });

    it('restaurar a meta moderada pede confirmação e só então chama a API', async () => {
        const { api, user } = await openEditing();

        await user.click(screen.getByRole('button', { name: 'Restaurar meta moderada' }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Restaurar a meta moderada?' });
        expect(api.requests).toHaveLength(0);
        await user.click(within(dialog).getByRole('button', { name: 'Restaurar meta' }));

        expect(await screen.findByText('Meta moderada restaurada')).toBeInTheDocument();
        expect(api.requests).toEqual([{ method: 'POST', path: '/allocation/targets/reset', body: null }]);
        expect(track).toHaveBeenCalledWith('portfolio_targets_reset');
    });
});

describe('aportar: primeira vez, sem meta', () => {
    it('abre a meta em edição com a moderada e mostra o aporte depois de salvar', async () => {
        const api: TargetsApi = installTargetsApi({ classes: zeroedClasses() });
        renderRouterAt(PATH, { signedIn: true });
        const user: UserEvent = userEvent.setup();

        expect(await screen.findByRole('textbox', { name: 'Meta de Cripto' })).toHaveValue('5');
        expect(screen.getByText('Total: 100%')).toBeInTheDocument();
        expect(screen.queryByRole('heading', { name: 'Quanto você vai investir?' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Cancelar' })).not.toBeInTheDocument();

        await user.click(saveButton());

        expect(await screen.findByRole('heading', { name: 'Quanto você vai investir?' })).toBeInTheDocument();
        expect(api.requests[0]).toMatchObject({ method: 'PUT', path: '/allocation/targets/classes' });
        expect(screen.getByRole('button', { name: 'Editar metas' })).toBeInTheDocument();
    });
});
