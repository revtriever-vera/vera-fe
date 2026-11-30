import { act } from 'react';
import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { Sustain } from '../types';
import { canonicalSummary } from '../../../../test/fixtures/spending';
import {
    needsPortfolioDataSustain,
    onlySpendingSustain,
    readySustain,
    sustainIncome,
    sustainProjection
} from '../../../../test/fixtures/sustain';
import { server } from '../../../../test/msw/server';
import { renderRouterAt } from '../../../../test/router';

const CARD: RegExp = /^Seus investimentos pagam/;

function openSummary(sustain: Sustain): void {
    server.use(
        http.get('*/spending/summary', (): Response => HttpResponse.json(canonicalSummary())),
        http.get('*/sustain', (): Response => HttpResponse.json(sustain))
    );
    renderRouterAt('/spending', { signedIn: true });
}

function kpis(): HTMLElement {
    return screen.getByRole('region', { name: 'Indicadores do mês' });
}

describe('quinto cartão: seus investimentos pagam', () => {
    it('entra na fileira dos indicadores com a porcentagem e a renda contra os gastos', async () => {
        openSummary(readySustain());

        const card: HTMLElement = await within(await screen.findByRole('region', { name: 'Indicadores do mês' })).findByRole('button', {
            name: CARD
        });
        expect(card).toHaveTextContent('17%');
        expect(card).toHaveTextContent(/R\$\s1\.240 de R\$\s6\.900 por mês/);
        expect(kpis().children).toHaveLength(5);
    });

    it('o tooltip mostra a cobertura dos fixos, os proventos e o convite para simular', async () => {
        openSummary(readySustain());
        const card: HTMLElement = await within(await screen.findByRole('region', { name: 'Indicadores do mês' })).findByRole('button', {
            name: CARD
        });

        act(() => {
            card.focus();
        });

        const tip: HTMLElement = (await screen.findAllByRole('tooltip'))[0] as HTMLElement;
        expect(within(tip).getByText(/Seus investimentos rendem R\$\s1\.240 por mês/)).toBeInTheDocument();
        expect(within(tip).getByText('Dos gastos fixos, já cobrem 31%.')).toBeInTheDocument();
        expect(within(tip).getByText(/caíram R\$\s5\.280 em proventos/)).toBeInTheDocument();
        expect(within(tip).getByText('Clique para simular em quanto tempo eles pagam tudo.')).toBeInTheDocument();
    });

    it('sem proventos o tooltip pede a Movimentação da B3', async () => {
        openSummary(
            readySustain({ income: sustainIncome({ state: 'no_history', months: 0, fromMonth: null, toMonth: null, totalMinor: null }) })
        );
        const card: HTMLElement = await screen.findByRole('button', { name: CARD });

        act(() => {
            card.focus();
        });

        const tip: HTMLElement = (await screen.findAllByRole('tooltip'))[0] as HTMLElement;
        expect(within(tip).getByRole('link', { name: 'Mande a Movimentação da B3 para ver seus proventos' })).toBeInTheDocument();
    });
});

describe('quinto cartão: simulação', () => {
    it('o clique abre a simulação com o aporte, o aviso e a conta', async () => {
        const user: UserEvent = userEvent.setup();
        openSummary(readySustain({ projection: sustainProjection() }));

        await user.click(await screen.findByRole('button', { name: CARD }));

        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Seu dinheiro te sustenta?' });
        expect(within(dialog).getByText('No ritmo de R$ 1.500 por mês, cobrem 100% em 2055.')).toBeInTheDocument();
        expect(within(dialog).getByText(/Estimativa em dinheiro de hoje/)).toBeInTheDocument();
        await user.click(within(dialog).getByRole('button', { name: 'Ver a conta' }));

        const explain: HTMLElement = await screen.findByRole('dialog', { name: 'A conta do sustento' });
        expect(within(explain).getByText('Renda que seus investimentos sustentam')).toBeInTheDocument();
        await user.click(within(explain).getAllByRole('button', { name: 'Fechar' }).at(-1) as HTMLElement);

        expect(await screen.findByRole('dialog', { name: 'Seu dinheiro te sustenta?' })).toBeInTheDocument();
        await user.click(within(screen.getByRole('dialog')).getAllByRole('button', { name: 'Fechar' }).at(-1) as HTMLElement);
        await waitFor(() => {
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        });
    });
});

describe('quinto cartão: quando some', () => {
    it.each([
        ['sem carteira', needsPortfolioDataSustain()],
        ['com os Investimentos desligados', onlySpendingSustain()]
    ])('%s não aparece e a fileira fica com quatro', async (_name: string, sustain: Sustain) => {
        openSummary(sustain);

        await screen.findByRole('heading', { name: 'Para onde foi o dinheiro' });
        expect(screen.queryByRole('button', { name: CARD })).not.toBeInTheDocument();
        expect(kpis().children).toHaveLength(4);
    });
});
