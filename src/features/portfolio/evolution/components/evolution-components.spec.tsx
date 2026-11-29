import { describe, expect, it, vi, type Mock } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { readyEvolution, STOCKS_ID } from '../../../../../test/fixtures/evolution';
import { renderWithProviders } from '../../../../../test/render';
import { classSeries } from '../lib/evolution-series';
import type { EvolutionFormat } from '../lib/use-evolution-format';
import type { Evolution, EvolutionPoint } from '../types';
import { ChartScrubber } from '@/shared/ui/chart-scrubber';
import { ClassRanking } from './class-ranking';
import { ContributionByClass } from './contribution-by-class';
import { HistoryQualityNote } from './history-quality-note';

const FORMAT: EvolutionFormat = {
    money: (amountMinor: number): string => `$${String(amountMinor)}`,
    compact: (amountMinor: number): string => `$${String(amountMinor)}`,
    share: (bps: number): string => `${String(bps / 100)}%`,
    pointLabel: (point: EvolutionPoint): string => point.date,
    monthYear: (date: string): string => date
};

function renderScrubber(onChange: Mock<(index: number) => void>): HTMLElement {
    render(
        <ChartScrubber
            label="Mês"
            count={5}
            index={2}
            valueText="x"
            toIndex={(ratio: number): number => Math.round(ratio * 4)}
            onChange={onChange}
        />
    );
    return screen.getByRole('slider', { name: 'Mês' });
}

describe('ChartScrubber', () => {
    it('anda pelo teclado e ignora outras teclas', async () => {
        const onChange: Mock<(index: number) => void> = vi.fn<(index: number) => void>();
        const slider: HTMLElement = renderScrubber(onChange);
        const user: UserEvent = userEvent.setup();
        slider.focus();
        await user.keyboard('{Home}{End}{ArrowRight}{ArrowDown}a');
        expect(onChange.mock.calls.map((call: [number]): number => call[0])).toEqual([0, 4, 3, 1]);
    });

    it('o toque escolhe o ponto pela posição', () => {
        const onChange: Mock<(index: number) => void> = vi.fn<(index: number) => void>();
        const slider: HTMLElement = renderScrubber(onChange);
        fireEvent.pointerDown(slider, { clientX: 10 });
        expect(onChange).toHaveBeenCalledWith(0);
    });
});

describe('blocos sem dado', () => {
    it('o ranking sem classes com valor e o aporte vazio dizem que não há', () => {
        const evolution: Evolution = readyEvolution();
        renderWithProviders(<ClassRanking ranking={[]} series={classSeries(evolution)} estimated={false} format={FORMAT} />);
        renderWithProviders(
            <ContributionByClass rows={[{ classId: STOCKS_ID, contributionMinor: 0 }]} series={classSeries(evolution)} format={FORMAT} />
        );
        expect(screen.getByText('Ainda não há classes com valor no período.')).toBeInTheDocument();
        expect(screen.getByText('Nenhum aporte no período.')).toBeInTheDocument();
    });

    it('aporte de classe que não existe mais aparece como sem classe', () => {
        renderWithProviders(<ContributionByClass rows={[{ classId: null, contributionMinor: 10 }]} series={[]} format={FORMAT} />);
        expect(screen.getByText('Sem classe')).toBeInTheDocument();
    });

    it('sem estimativa e sem ativo fora, o rodapé some', () => {
        const { container } = renderWithProviders(<HistoryQualityNote quality={{ estimatedMonths: 0, hasMissing: false }} />);
        expect(container).toBeEmptyDOMElement();
    });
});
