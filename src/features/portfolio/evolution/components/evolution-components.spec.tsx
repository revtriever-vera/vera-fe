import { describe, expect, it, vi, type Mock } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { renderWithProviders } from '../../../../../test/render';
import { ChartScrubber } from '@/shared/ui/chart-scrubber';
import { HistoryQualityNote } from './history-quality-note';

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
    it('sem estimativa e sem ativo fora, o rodapé some', () => {
        const { container } = renderWithProviders(<HistoryQualityNote quality={{ estimatedMonths: 0, hasMissing: false }} />);
        expect(container).toBeEmptyDOMElement();
    });
});
