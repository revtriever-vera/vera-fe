import { describe, expect, it } from 'vitest';
import type { XTick } from '@/shared/ui/chart-frame';
import { calendarMonthTicks, dateRatio, monthTicks, type DateWindow, type MonthStart } from './month-ticks';

describe('monthTicks', () => {
    it('um rótulo por mês quando cabe', () => {
        const ticks: readonly XTick[] = monthTicks(['jan', 'fev', 'mar']);

        expect(ticks.map((tick: XTick): string => tick.label)).toEqual(['jan', 'fev', 'mar']);
        expect(ticks[0]?.ratio).toBeCloseTo(1 / 6);
        expect(ticks[2]?.ratio).toBeCloseTo(5 / 6);
        expect(ticks.map((tick: XTick): boolean => tick.narrowHidden)).toEqual([false, true, false]);
    });

    it('pula meses quando são muitos, sem perder o último', () => {
        const labels: readonly string[] = Array.from({ length: 25 }, (_: unknown, index: number): string => String(index));
        const ticks: readonly XTick[] = monthTicks(labels);

        expect(ticks.map((tick: XTick): string => tick.label)).toEqual(['0', '3', '6', '9', '12', '15', '18', '21', '24']);
    });

    it('o rótulo do fim nunca encosta no anterior, nem no celular (B25)', () => {
        const labels: readonly string[] = Array.from({ length: 22 }, (_: unknown, index: number): string =>
            index === 21 ? 'Hoje' : String(index)
        );
        const ticks: readonly XTick[] = monthTicks(labels);
        const narrow: readonly string[] = ticks
            .filter((tick: XTick): boolean => !tick.narrowHidden)
            .map((tick: XTick): string => tick.label);

        expect(ticks.map((tick: XTick): string => tick.label)).toEqual(['0', '2', '4', '6', '8', '10', '12', '14', '16', '18', 'Hoje']);
        expect(narrow).toEqual(['0', '4', '8', '12', '16', 'Hoje']);
    });

    it('com um mês por rótulo, o fim aparece no celular e o vizinho sai', () => {
        const labels: readonly string[] = Array.from({ length: 12 }, (_: unknown, index: number): string => String(index));
        const narrow: readonly string[] = monthTicks(labels)
            .filter((tick: XTick): boolean => !tick.narrowHidden)
            .map((tick: XTick): string => tick.label);

        expect(narrow).toEqual(['0', '2', '4', '6', '8', '11']);
    });
});

describe('calendarMonthTicks', () => {
    const window: DateWindow = { fromDate: '2025-10-17', toDate: '2026-01-09' };

    it('a posição x é proporcional aos dias', () => {
        expect(dateRatio('2025-10-17', window)).toBe(0);
        expect(dateRatio('2025-11-28', window)).toBe(0.5);
        expect(dateRatio('2026-01-09', window)).toBe(1);
        expect(dateRatio('2026-02-01', window)).toBe(1);
        expect(dateRatio('2026-01-09', { fromDate: '2026-01-09', toDate: '2026-01-09' })).toBe(1);
    });

    it('marca o começo de cada mês, com o ano no primeiro e em janeiro, e termina no hoje', () => {
        const ticks: readonly XTick[] = calendarMonthTicks(
            window,
            (start: MonthStart): string => (start.withYear ? `${start.date}*` : start.date),
            'Hoje'
        );

        expect(ticks.map((tick: XTick): string => tick.label)).toEqual(['2025-11-01*', '2025-12-01', '2026-01-01*', 'Hoje']);
        expect(ticks[0]?.ratio).toBeCloseTo(15 / 84);
        expect(ticks.map((tick: XTick): boolean => tick.narrowHidden)).toEqual([false, false, true, false]);
    });

    it('um mês colado no hoje não ganha rótulo', () => {
        const ticks: readonly XTick[] = calendarMonthTicks(
            { fromDate: '2026-09-11', toDate: '2026-12-02' },
            (start: MonthStart): string => start.date,
            'Hoje'
        );

        expect(ticks.map((tick: XTick): string => tick.label)).toEqual(['2026-10-01', '2026-11-01', 'Hoje']);
    });
});
