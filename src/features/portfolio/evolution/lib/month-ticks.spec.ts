import { describe, expect, it } from 'vitest';
import type { XTick } from '@/shared/ui/chart-frame';
import { monthTicks } from './month-ticks';

describe('monthTicks', () => {
    it('um rótulo por mês quando cabe', () => {
        const ticks: readonly XTick[] = monthTicks(['jan', 'fev', 'mar']);

        expect(ticks.map((tick: XTick): string => tick.label)).toEqual(['jan', 'fev', 'mar']);
        expect(ticks[0]?.ratio).toBe(0);
        expect(ticks[2]?.ratio).toBe(1);
        expect(ticks.map((tick: XTick): boolean => tick.narrowHidden)).toEqual([false, true, false]);
    });

    it('pula meses quando são muitos, sem perder o último', () => {
        const labels: readonly string[] = Array.from({ length: 25 }, (_: unknown, index: number): string => String(index));
        const ticks: readonly XTick[] = monthTicks(labels);

        expect(ticks.map((tick: XTick): string => tick.label)).toEqual(['0', '3', '6', '9', '12', '15', '18', '21', '24']);
    });
});
