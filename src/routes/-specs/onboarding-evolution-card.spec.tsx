import { describe, expect, it } from 'vitest';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { AnyRouter } from '@tanstack/react-router';
import { http, HttpResponse } from 'msw';
import type { EvolutionPreviewCard } from '@/features/onboarding/types';
import type { Evolution } from '@/features/portfolio/evolution/types';
import { problem } from '../../../test/fixtures/auth';
import { buildingEvolution, readyEvolution } from '../../../test/fixtures/evolution';
import { conversation, message } from '../../../test/fixtures/onboarding';
import { evolutionPreviewCard } from '../../../test/fixtures/onboarding-portfolio';
import { mockPortfolioScript } from '../../../test/helpers/onboarding-portfolio-api';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

const SPEECH: string = 'Desde nov/2019 você fez 214 operações e aportou R$ 82.400,00. Estou montando a sua evolução mês a mês.';
const TITLE: string = 'Sua evolução desde novembro de 2019';

function serveEvolution(...responses: readonly Evolution[]): { readonly count: () => number } {
    let asked: number = 0;
    server.use(
        http.get('*/portfolio/evolution', (): Response => {
            asked += 1;
            return HttpResponse.json(responses[Math.min(asked, responses.length) - 1]);
        })
    );
    return { count: (): number => asked };
}

async function openChatWith(preview: EvolutionPreviewCard): Promise<{ readonly router: AnyRouter; readonly card: HTMLElement }> {
    mockPortfolioScript(
        conversation({
            step: 'target',
            modules: { portfolio: true, spending: false },
            messages: [message('vera', 'Salvei na carteira.'), message('vera', SPEECH, { card: preview, open: false })]
        })
    );
    const router: AnyRouter = renderRouterAt('/onboarding', { signedIn: true });
    const card: HTMLElement = await screen.findByRole('region', { name: TITLE });
    return { router, card };
}

describe('/onboarding: cartão da evolução', () => {
    it('com building mostra os números exatos e Montando…, e a mini linha surge quando fica pronta', async () => {
        const api: { readonly count: () => number } = serveEvolution(buildingEvolution(), readyEvolution());
        const { card } = await openChatWith(evolutionPreviewCard());

        expect(within(card).getByText('214 operações importadas')).toBeInTheDocument();
        expect(within(card).getByText('R$ 82.400,00')).toBeInTheDocument();
        expect(await within(card).findByText('Montando sua evolução mês a mês…')).toBeInTheDocument();
        expect(within(card).queryByRole('img')).not.toBeInTheDocument();

        expect(await within(card).findByRole('img', { name: /^Patrimônio de / }, { timeout: 8000 })).toBeInTheDocument();
        expect(within(card).getByText('Hoje')).toBeInTheDocument();
        expect(within(card).getByText('R$ 116.000,00')).toBeInTheDocument();
        expect(within(card).queryByText('Montando sua evolução mês a mês…')).not.toBeInTheDocument();
        expect(api.count()).toBe(2);
    }, 15_000);

    it('Ver a evolução abre a tela e voltar mostra o roteiro no mesmo ponto', async () => {
        serveEvolution(readyEvolution());
        const user: UserEvent = userEvent.setup();
        const { router, card } = await openChatWith(evolutionPreviewCard({ status: 'ready' }));
        expect(await within(card).findByRole('img', { name: /^Patrimônio de / })).toBeInTheDocument();

        await user.click(within(card).getByRole('link', { name: 'Ver a evolução' }));
        expect(await screen.findByRole('heading', { name: 'Patrimônio mês a mês' })).toBeInTheDocument();
        expect(router.state.location.pathname).toBe('/portfolio/evolution');

        const history: { back: () => void } = router.history as { back: () => void };
        act(() => {
            history.back();
        });
        expect(await screen.findByText(SPEECH)).toBeInTheDocument();
        expect(screen.getByRole('region', { name: TITLE })).toBeInTheDocument();
    });

    it('se a evolução não carrega, o cartão fica com os números e o link, sem a linha', async () => {
        server.use(http.get('*/portfolio/evolution', () => HttpResponse.json(problem('internal', 500), { status: 500 })));
        const { card } = await openChatWith(evolutionPreviewCard());

        await waitFor(() => {
            expect(within(card).queryByText('Montando sua evolução mês a mês…')).not.toBeInTheDocument();
        });
        expect(within(card).getByRole('link', { name: 'Ver a evolução' })).toHaveAttribute('href', '/portfolio/evolution');
        expect(within(card).getByText('R$ 82.400,00')).toBeInTheDocument();
        expect(within(card).getByText('214 operações importadas')).toBeInTheDocument();
        expect(within(card).queryByRole('img')).not.toBeInTheDocument();
    });

    it('sem aporte líquido positivo, o cartão não mostra Aportado', async () => {
        serveEvolution(readyEvolution());
        const { card } = await openChatWith(evolutionPreviewCard({ contributionMinor: 0, operationCount: 1, status: 'ready' }));

        expect(within(card).getByText('1 operação importada')).toBeInTheDocument();
        expect(await within(card).findByText('Hoje')).toBeInTheDocument();
        expect(within(card).queryByText('Aportado')).not.toBeInTheDocument();
    });

    it('o valor de hoje com preço estimado leva o selo, e o trecho estimado da linha tem a legenda', async () => {
        const ready: Evolution = readyEvolution();
        const points: Evolution['points'] = ready.points.map((point: Evolution['points'][number]) => ({
            ...point,
            quality: { ...point.quality, estimatedShareBps: 2500 }
        }));
        serveEvolution(readyEvolution({ points }));
        const { card } = await openChatWith(evolutionPreviewCard({ status: 'ready' }));

        expect(await within(card).findByText('Estimado: 25% do valor')).toBeInTheDocument();
        expect(within(card).getByText('Trecho com preço estimado')).toBeInTheDocument();
    });
});
