import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { screen, within } from '@testing-library/react';
import { feedReview, learnFeedPage } from '../../../../test/fixtures/study';
import { renderInRouter } from '../../../../test/helpers/render-in-router';
import { server } from '../../../../test/msw/server';
import type { LearnFeedReview } from '../types';
import { LearnFeed } from './learn-feed';

async function post(review: LearnFeedReview): Promise<HTMLElement> {
    server.use(http.get('*/learn/feed', (): Response => HttpResponse.json(learnFeedPage([review]))));
    renderInRouter(<LearnFeed search={{}} />);
    return screen.findByRole('article', { name: 'Seu novembro em números' });
}

describe('LearnFeed: post do Raio-X do mês', () => {
    it('tem a capa do mês, a data, a chamada completa e leva à página do mês', async () => {
        const card: HTMLElement = await post(feedReview());

        expect(within(card).getByText('Raio-X do mês')).toBeInTheDocument();
        expect(within(card).getByText('01/12/2026')).toBeInTheDocument();
        expect(
            within(card).getByText('A carteira rendeu +1,23% no mês. PETR4 foi o que mais se mexeu (−4,50%). Proventos: R$ 123,45.')
        ).toBeInTheDocument();
        expect(within(card).getByRole('link', { name: 'Seu novembro em números' })).toHaveAttribute('href', '/learn/review/2026-11');
    });

    it('sem retorno a chamada traz o movimento e os proventos', async () => {
        const card: HTMLElement = await post(feedReview({ returnPct: null }));

        expect(within(card).getByText('PETR4 foi o que mais se mexeu no mês (−4,50%). Proventos: R$ 123,45.')).toBeInTheDocument();
    });

    it('com retorno e sem movimento traz o retorno e os proventos', async () => {
        const card: HTMLElement = await post(feedReview({ topMover: null, incomeMinor: 0 }));

        expect(within(card).getByText('A carteira rendeu +1,23% no mês. Proventos: R$ 0,00.')).toBeInTheDocument();
    });

    it('sem retorno nem movimento só convida a ver o mês', async () => {
        const card: HTMLElement = await post(feedReview({ returnPct: null, topMover: null }));

        expect(within(card).getByText('Veja como foi o seu mês.')).toBeInTheDocument();
    });

    it('com Gastos e Investimentos ligados traz quanto os investimentos pagaram dos gastos no mês', async () => {
        const card: HTMLElement = await post(feedReview({ sustainCoveragePct: 5.37 }));

        expect(within(card).getByText('Seus investimentos pagaram 5% dos seus gastos em novembro.')).toBeInTheDocument();
    });

    it('abaixo de 1% mostra uma casa decimal, sem arredondar para cima', async () => {
        const low: HTMLElement = await post(feedReview({ sustainCoveragePct: 0.47 }));

        expect(within(low).getByText('Seus investimentos pagaram 0,4% dos seus gastos em novembro.')).toBeInTheDocument();
    });

    it('sem o número do mês não traz a linha', async () => {
        const card: HTMLElement = await post(feedReview());

        expect(within(card).queryByText(/Seus investimentos pagaram/)).not.toBeInTheDocument();
    });
});
