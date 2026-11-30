import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { Evolution } from '@/features/portfolio/evolution/types';
import { excludedHolding, readyEvolution, simulatedEvolution } from '../../../test/fixtures/evolution';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

const SIMULATED: string = 'Simulação: carteira de hoje';
const BY_CLASS: string = 'Valor de cada classe em cada data';
const EXPLANATION: RegExp = /Não é o que você tinha nem quanto você ganhou/;

function serve(response: Evolution | Omit<Evolution, 'simulation'>): void {
    server.use(http.get('*/portfolio/evolution', (): Response => HttpResponse.json(response)));
}

function oldResponse(): Omit<Evolution, 'simulation'> {
    const { simulation: _ignored, ...old }: Evolution = readyEvolution();
    return old;
}

function text(element: HTMLElement): string {
    return (element.textContent ?? '').replace(/\u00a0/g, ' ');
}

async function openWeekly(evolution: Evolution): Promise<HTMLElement> {
    serve(evolution);
    renderRouterAt('/net-worth', { signedIn: true });
    return screen.findByRole('img', { name: SIMULATED });
}

describe('Evolução semanal simulada', () => {
    it('com a simulação, mostra a linha, a legenda e a frase, sem o gráfico por classe nem o período', async () => {
        await openWeekly(simulatedEvolution());

        const legend: HTMLElement = screen.getByRole('list', { name: 'Linhas do gráfico' });
        expect(within(legend).getByText(SIMULATED)).toBeInTheDocument();
        expect(within(legend).getByText('Seus investimentos (real)')).toBeInTheDocument();
        expect(screen.getByText(EXPLANATION)).toBeInTheDocument();
        expect(screen.queryByRole('table', { name: BY_CLASS })).not.toBeInTheDocument();
        expect(screen.queryByRole('radiogroup', { name: 'Período' })).not.toBeInTheDocument();
        expect(screen.queryByRole('radio', { name: 'Desde o início' })).not.toBeInTheDocument();
    });

    it('sem a simulação, fica o gráfico por classe com o período', async () => {
        serve(readyEvolution());
        renderRouterAt('/net-worth', { signedIn: true });

        expect(await screen.findByRole('table', { name: BY_CLASS })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: 'Desde o início', checked: true })).toBeInTheDocument();
        expect(screen.queryByRole('img', { name: SIMULATED })).not.toBeInTheDocument();
        expect(screen.queryByText(EXPLANATION)).not.toBeInTheDocument();
    });

    it('a resposta sem o campo novo deixa a tela como era', async () => {
        serve(oldResponse());
        renderRouterAt('/net-worth', { signedIn: true });

        expect(await screen.findByRole('table', { name: BY_CLASS })).toBeInTheDocument();
        expect(screen.queryByRole('img', { name: SIMULATED })).not.toBeInTheDocument();
    });

    it('a tabela para leitor de tela traz as semanas simuladas e os pontos reais', async () => {
        await openWeekly(simulatedEvolution());

        const table: HTMLElement = screen.getByRole('table', { name: 'Simulação e valores reais em cada data' });
        const rows: HTMLElement[] = within(table).getAllByRole('row');
        expect(rows).toHaveLength(15);
        expect(text(rows[1] as HTMLElement)).toBe('Semana até 11/09/2026R$ 110.000,00');
        expect(text(rows[9] as HTMLElement)).toBe('31/10/2026R$ 110.000,00');
        expect(text(rows[14] as HTMLElement)).toBe('HojeR$ 116.000,00R$ 116.000,00');
    });
});

describe('Evolução semanal simulada: o tooltip', () => {
    it('a semana simulada tem o selo e a divisão por classe; o marcador real não tem', async () => {
        const user: UserEvent = userEvent.setup();
        await openWeekly(simulatedEvolution());
        const slider: HTMLElement = screen.getByRole('slider', { name: 'Data da simulação' });

        slider.focus();
        await user.keyboard('{Home}');
        expect(screen.getByText('Simulado')).toBeInTheDocument();
        expect(screen.getByText('Ações Brasil')).toBeInTheDocument();
        expect(slider.getAttribute('aria-valuetext')?.replace(/\u00a0/g, ' ')).toBe('Semana até 11/09/2026: simulado, R$ 110.000,00');

        await user.keyboard('{ArrowRight>8/}');
        expect(screen.queryByText('Simulado')).not.toBeInTheDocument();
        expect(screen.getAllByText('Seus investimentos (real)')).toHaveLength(2);
    });

    it('no hoje com 85% de cobertura, mostra o real e o da cesta', async () => {
        await openWeekly(simulatedEvolution({ coverageBps: 8500, excluded: [excludedHolding('crypto', 1_740_000)] }, 9_860_000));

        expect(text(screen.getByText(/^Real:/))).toBe('Real: R$ 116.000,00');
        expect(text(screen.getByText(/^Simulação \(só a cesta\):/))).toBe('Simulação (só a cesta): R$ 98.600,00');
        expect(screen.queryByText('Simulado')).not.toBeInTheDocument();
    });

    it('no hoje com cobertura total, só o real', async () => {
        await openWeekly(simulatedEvolution());

        expect(text(screen.getByText(/^Real:/))).toBe('Real: R$ 116.000,00');
        expect(screen.queryByText(/^Simulação \(só a cesta\):/)).not.toBeInTheDocument();
    });
});
