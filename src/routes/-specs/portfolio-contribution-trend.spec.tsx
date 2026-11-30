import { describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { sampleSuggestion } from '../../../test/fixtures/contribution';
import { sixMonthEvolution } from '../../../test/fixtures/evolution';
import { installContributionApi } from '../../../test/helpers/contribution-api';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

const PATH: string = '/portfolio/contribution?amount=10000';
const FELL: string = 'O peso de Renda fixa IPCA+ caiu de 10% para 7% em seis meses. A meta é 12%.';

describe('aporte: o porquê da evolução', () => {
    it('a frase entra quando a evolução chega, sem segurar a sugestão', async () => {
        installContributionApi();
        server.use(
            http.get('*/portfolio/evolution', async () => {
                await delay(300);
                return HttpResponse.json(sixMonthEvolution());
            })
        );
        renderRouterAt(PATH, { signedIn: true });

        await screen.findByText('Renda fixa IPCA+');
        expect(screen.queryByText(FELL)).not.toBeInTheDocument();
        expect(await screen.findByText(FELL)).toBeInTheDocument();
    });

    it('a evolução é pedida junto com a sugestão, não depois dela', async () => {
        const order: string[] = [];
        installContributionApi();
        server.use(
            http.post('*/portfolio/contributions/suggest', async () => {
                order.push('suggest');
                await delay(300);
                return HttpResponse.json(sampleSuggestion());
            }),
            http.get('*/portfolio/evolution', () => {
                order.push('evolution');
                return HttpResponse.json(sixMonthEvolution());
            })
        );
        renderRouterAt(PATH, { signedIn: true });

        await waitFor(() => {
            expect(order).toContain('evolution');
        });
        expect(screen.queryByRole('list', { name: 'Sugestão por classe' })).not.toBeInTheDocument();
        expect(await screen.findByText(FELL)).toBeInTheDocument();
    });

    it('sem a rota da evolução na API, a página funciona como antes, sem frase e sem erro', async () => {
        installContributionApi();
        server.use(
            http.get('*/portfolio/evolution', () =>
                HttpResponse.json({ type: 'not_found', title: 'x', status: 404, detail: 'Cannot GET', requestId: null }, { status: 404 })
            )
        );
        renderRouterAt(PATH, { signedIn: true });

        await screen.findByRole('list', { name: 'Sugestão por classe' });
        expect(screen.getByText('7,3% → 7,5% (meta 12%)')).toBeInTheDocument();
        expect(screen.queryByText(/O peso de/)).not.toBeInTheDocument();
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
});
