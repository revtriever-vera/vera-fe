import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { track } from '@/shared/lib/analytics';
import type { CutsResponse } from '@/features/spending/types';
import { sessionIdentity } from '../../../../../test/fixtures/auth';
import { canonicalCuts } from '../../../../../test/fixtures/spending';
import { installCutsApi, type CutsApi } from '../../../../../test/helpers/cuts-api';
import { server } from '../../../../../test/msw/server';
import { renderRouterAt } from '../../../../../test/router';

vi.mock('@/shared/lib/analytics', () => ({ track: vi.fn() }));

const PATH: string = '/spending/cuts?month=2026-09';
const LINE: RegExp = /^Seus objetivos pedem R\$\s2\.100 por mês\.$/;

function withObjectives(objectives: CutsResponse['objectives']): CutsResponse {
    return { ...canonicalCuts('goal20'), objectives };
}

beforeEach(() => {
    vi.mocked(track).mockClear();
});

describe('Onde cortar: objetivos na meta', () => {
    it('diz quanto os objetivos pedem e oferece usar como meta', async () => {
        const api: CutsApi = installCutsApi({
            override: withObjectives({ monthlyNeededMinor: 210000, behindCount: 1, asGoalBps: 3750 })
        });
        const user: UserEvent = userEvent.setup();
        renderRouterAt(PATH, { signedIn: true });

        expect(await screen.findByText(LINE)).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: /^Usar R\$\s2\.100 como meta$/ }));

        expect(await screen.findByText('Meta atualizada pelos objetivos')).toBeInTheDocument();
        expect(api.puts).toEqual([{ savingsGoalBps: 3750 }]);
        expect(track).toHaveBeenCalledWith('spending_goal_from_objectives');
    });

    it('sem renda no mês não oferece o atalho', async () => {
        installCutsApi({ override: withObjectives({ monthlyNeededMinor: 210000, behindCount: 0, asGoalBps: null }) });
        renderRouterAt(PATH, { signedIn: true });

        expect(await screen.findByText(LINE)).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /como meta/ })).not.toBeInTheDocument();
    });

    it('com a meta já igual ao valor dos objetivos, não repete o atalho', async () => {
        installCutsApi({ savedBps: 2000, override: withObjectives({ monthlyNeededMinor: 210000, behindCount: 0, asGoalBps: 2000 }) });
        renderRouterAt(PATH, { signedIn: true });

        expect(await screen.findByText(LINE)).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /como meta/ })).not.toBeInTheDocument();
    });

    it('sem objetivo a pagar, a linha não aparece', async () => {
        installCutsApi();
        renderRouterAt(PATH, { signedIn: true });

        await screen.findByRole('slider', { name: 'Meta de economia' });
        expect(screen.queryByText(/Seus objetivos pedem/)).not.toBeInTheDocument();
    });

    it('quem só lê vê o valor, sem o atalho', async () => {
        installCutsApi({ override: withObjectives({ monthlyNeededMinor: 210000, behindCount: 1, asGoalBps: 3750 }) });
        renderRouterAt(PATH, { signedIn: true });
        server.use(http.get('*/auth/me', () => HttpResponse.json(sessionIdentity({ role: 'viewer' }))));

        expect(await screen.findByText(LINE)).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /como meta/ })).not.toBeInTheDocument();
    });

    it('com o teto de 90%, o botão mostra o valor gravado e o aviso sai no toast', async () => {
        const api: CutsApi = installCutsApi({
            override: { ...withObjectives({ monthlyNeededMinor: 2429200, behindCount: 1, asGoalBps: 9000 }), incomeMinor: 1200000 }
        });
        const user: UserEvent = userEvent.setup();
        renderRouterAt(PATH, { signedIn: true });

        await user.click(await screen.findByRole('button', { name: /^Usar R\$\s10\.800 como meta \(máximo de 90%\)$/ }));

        expect(await screen.findByText(/Meta limitada ao máximo de 90.*da renda/)).toBeInTheDocument();
        expect(api.puts).toEqual([{ savingsGoalBps: 9000 }]);
    });
});
