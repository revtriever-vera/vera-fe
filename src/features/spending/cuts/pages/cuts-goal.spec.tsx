import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { AnyRouter } from '@tanstack/react-router';
import { http, HttpResponse } from 'msw';
import { track } from '@/shared/lib/analytics';
import { canonicalCuts } from '../../../../../test/fixtures/spending';
import { goToNavPage } from '../../../../../test/helpers/app-nav';
import { installCutsApi, type CutsApi } from '../../../../../test/helpers/cuts-api';
import { server } from '../../../../../test/msw/server';
import { renderRouterAt } from '../../../../../test/router';

vi.mock('@/shared/lib/analytics', () => ({ track: vi.fn() }));

const PATH: string = '/spending/cuts?month=2026-09';
const SPACES: RegExp = /\s/g;

async function openPage(): Promise<{ user: UserEvent; router: AnyRouter }> {
    const user: UserEvent = userEvent.setup();
    const router: AnyRouter = renderRouterAt(PATH, { signedIn: true });
    await screen.findByRole('slider', { name: 'Meta de economia' });
    return { user, router };
}

function slideTo(percent: number): void {
    fireEvent.change(screen.getByRole('slider', { name: 'Meta de economia' }), { target: { value: String(percent) } });
}

beforeEach(() => {
    vi.mocked(track).mockClear();
});

describe('Sua meta: controle', () => {
    it('arrastar para 35% faz uma chamada com goalBps=3500 depois do debounce', async () => {
        const api: CutsApi = installCutsApi();
        await openPage();
        await screen.findByText(/faltam R\$/);
        const before: number = api.requests.length;

        slideTo(30);
        slideTo(35);
        expect(api.requests).toHaveLength(before);

        await waitFor(() => {
            expect(api.requests).toHaveLength(before + 1);
        });
        expect(api.requests.at(-1)?.get('goalBps')).toBe('3500');
        expect(
            await screen.findByText('faltam R$ 6.440', { normalizer: (value: string): string => value.replace(SPACES, ' ') })
        ).toBeInTheDocument();
    });

    it('os botões − e + andam um ponto e o slider expõe valor e limites', async () => {
        installCutsApi();
        const { user } = await openPage();
        const slider: HTMLElement = screen.getByRole('slider', { name: 'Meta de economia' });
        expect(slider).toHaveAttribute('aria-valuetext', '20% da renda');
        expect(slider).toHaveAttribute('min', '5');
        expect(slider).toHaveAttribute('max', '60');

        await user.click(screen.getByRole('button', { name: 'Aumentar a meta' }));
        expect(slider).toHaveValue('21');
        await user.click(screen.getByRole('button', { name: 'Diminuir a meta' }));
        await user.click(screen.getByRole('button', { name: 'Diminuir a meta' }));
        expect(slider).toHaveAttribute('aria-valuetext', '19% da renda');
    });

    it('no limite de 5%, o − fica indisponível mas continua focável', async () => {
        installCutsApi();
        const { user } = await openPage();
        slideTo(5);

        const minus: HTMLElement = screen.getByRole('button', { name: 'Diminuir a meta' });
        expect(minus).toHaveAttribute('aria-disabled', 'true');
        await user.click(minus);
        expect(screen.getByRole('slider', { name: 'Meta de economia' })).toHaveValue('5');
    });
});

describe('Sua meta: salvar', () => {
    it('Salvar meta só aparece com a meta alterada e grava com PUT', async () => {
        const api: CutsApi = installCutsApi();
        const { user } = await openPage();
        expect(screen.queryByRole('button', { name: 'Salvar meta' })).not.toBeInTheDocument();

        slideTo(35);
        await user.click(await screen.findByRole('button', { name: 'Salvar meta' }));

        await waitFor(() => {
            expect(api.puts).toEqual([{ savingsGoalBps: 3500 }]);
        });
        expect(await screen.findByText('Meta salva')).toBeInTheDocument();
        expect(track).toHaveBeenCalledWith('spending_goal_saved');
        await waitFor(() => {
            expect(screen.queryByRole('button', { name: 'Salvar meta' })).not.toBeInTheDocument();
        });
    });

    it('falha ao salvar mostra o erro e mantém o rascunho', async () => {
        installCutsApi();
        server.use(
            http.put('*/spending/settings', () =>
                HttpResponse.json({ type: 'validation_failed', title: 'x', status: 422, detail: 'd', requestId: null }, { status: 422 })
            )
        );
        const { user } = await openPage();

        slideTo(35);
        await user.click(await screen.findByRole('button', { name: 'Salvar meta' }));

        expect(await screen.findByText('Confira os dados informados e tente de novo.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Salvar meta' })).toBeInTheDocument();
    });

    it('sair com a meta alterada pede confirmação; sem alteração, sai direto', async () => {
        installCutsApi();
        const { user, router } = await openPage();
        slideTo(35);

        await goToNavPage(user, 'Gastos', 'Transações');
        expect(await screen.findByText('Sair sem salvar a meta?')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Continuar editando' }));
        slideTo(20);

        await goToNavPage(user, 'Gastos', 'Transações');
        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/spending/transactions');
        });
    });
});

describe('Sua meta: meta batida', () => {
    it('mostra o que passou da meta e Aportar leva o mesmo valor', async () => {
        installCutsApi({ savedBps: 1000 });
        const { user } = await openPage();

        expect(await screen.findByText('meta batida')).toBeInTheDocument();
        expect(
            screen.getByText('R$ 560 acima da meta', { normalizer: (value: string): string => value.replace(SPACES, ' ') })
        ).toBeInTheDocument();
        const link: HTMLElement = screen.getByRole('link', { name: 'Aportar' });
        expect(link).toHaveAttribute('href', '/net-worth?open=contribute&amount=560');
        await user.click(link);
        expect(track).toHaveBeenCalledWith('spending_contribution_shortcut');
    });

    it('R$ 81,50 acima: o texto e o Aportar usam os mesmos R$ 82', async () => {
        installCutsApi({ override: { ...canonicalCuts('goal10'), surplusMinor: 8150 } });
        await openPage();

        expect(
            await screen.findByText('R$ 82 acima da meta', { normalizer: (value: string): string => value.replace(SPACES, ' ') })
        ).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Aportar' })).toHaveAttribute('href', '/net-worth?open=contribute&amount=82');
    });
});
