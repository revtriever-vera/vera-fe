import { afterEach, describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { screen, within } from '@testing-library/react';
import type { GoalView, GoalsList } from '@/features/portfolio/goals/types';
import type { HoldingView } from '@/features/portfolio/types';
import { behindTravel, goal, goalHolding, goalsList } from '../../../test/fixtures/goals';
import { sampleHoldings } from '../../../test/fixtures/portfolio';
import { mockHoldingsApi } from '../../../test/helpers/holdings-api';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

afterEach(() => {
    server.events.removeAllListeners();
});

function serveGoals(list: GoalsList): void {
    server.use(http.get('*/goals', () => HttpResponse.json(list)));
}

describe('/portfolio/assets: selo do objetivo no ativo', () => {
    it('marca o ativo vinculado com o nome e a parte, e ignora vínculo removido', async () => {
        mockHoldingsApi();
        const target: HoldingView = sampleHoldings().data[0] as HoldingView;
        const reserve: GoalView = goal({
            holdings: [goalHolding({ kind: target.kind, holdingId: target.id, shareBps: 6000 })]
        });
        const travel: GoalView = behindTravel({
            holdings: [goalHolding({ kind: target.kind, holdingId: target.id, shareBps: 2500, removed: true })]
        });
        serveGoals(goalsList([reserve, travel]));
        renderRouterAt('/portfolio/assets', { signedIn: true });

        const badges: HTMLElement[] = await screen.findAllByRole('list', { name: 'Objetivos deste ativo' });
        expect(badges.length).toBeGreaterThan(0);
        const first: HTMLElement = badges[0] as HTMLElement;
        expect(within(first).getByText('Reserva de emergência 60%')).toBeInTheDocument();
        expect(screen.queryByText(/Viagem 25%/)).not.toBeInTheDocument();
    });
});
