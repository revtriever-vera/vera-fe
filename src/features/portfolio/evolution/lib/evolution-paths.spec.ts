import { describe, expect, it } from 'vitest';
import { evolutionPoints, readyEvolution } from '../../../../../test/fixtures/evolution';
import type { EvolutionPoint } from '../types';
import { PLOT_HEIGHT } from '@/shared/lib/chart-scale';
import {
    barWidth,
    flowBars,
    flowScale,
    lineRuns,
    monthSlots,
    seriesOrder,
    stackCeiling,
    stackSegments,
    stackValues,
    valueCeiling,
    zeroLine,
    type BarSlot,
    type FlowBar,
    type StackSegment
} from './evolution-paths';
import { classSeries } from './evolution-series';

function withEstimate(point: EvolutionPoint, estimatedShareBps: number): EvolutionPoint {
    return { ...point, quality: { ...point.quality, estimatedShareBps } };
}

describe('lineRuns', () => {
    it('separa o trecho com preço estimado, ligado aos vizinhos', () => {
        const runs: ReturnType<typeof lineRuns> = lineRuns(evolutionPoints(), valueCeiling(evolutionPoints()));
        expect(runs.map((run: { estimated: boolean }): boolean => run.estimated)).toEqual([true, false]);
        expect(runs[0]?.d.split(' ')).toHaveLength(3);
        expect(runs[1]?.d.split(' ')).toHaveLength(2);
    });

    it('sem estimativa é uma linha só, e um ponto sozinho também', () => {
        const clean: EvolutionPoint[] = evolutionPoints().map((point: EvolutionPoint): EvolutionPoint => withEstimate(point, 0));
        expect(lineRuns(clean, 1)).toHaveLength(1);
        expect(lineRuns(clean.slice(0, 1), 1)).toHaveLength(1);
    });

    it('volta a ser sólido depois de um trecho estimado no começo', () => {
        const points: EvolutionPoint[] = evolutionPoints().map((point: EvolutionPoint, index: number): EvolutionPoint =>
            withEstimate(point, index === 0 ? 100 : 0)
        );
        expect(lineRuns(points, 1).map((run: { estimated: boolean }): boolean => run.estimated)).toEqual([true, false]);
    });
});

describe('barras empilhadas por classe', () => {
    it('uma barra por mês, segmentos na ordem das classes, começando do zero', () => {
        const evolution: ReturnType<typeof readyEvolution> = readyEvolution();
        const series: ReturnType<typeof classSeries> = classSeries(evolution);
        const slots: readonly BarSlot[] = monthSlots(evolution.points);
        const max: number = stackCeiling(slots, []);
        const segments: readonly StackSegment[] = stackSegments(slots, seriesOrder(series), max);
        const first: readonly StackSegment[] = segments.filter((segment: StackSegment): boolean => segment.key.startsWith('0-'));

        expect(slots).toHaveLength(evolution.points.length);
        expect(max).toBe(15_000_000);
        expect(first.map((segment: StackSegment): string => segment.seriesKey)).toEqual(
            series.map((item: { key: string }): string => item.key)
        );
        expect((first[0]?.y ?? 0) + (first[0]?.height ?? 0)).toBe(PLOT_HEIGHT);
        expect(first[1]?.y ?? 0).toBeLessThan(first[0]?.y ?? 0);
        expect(segments.every((segment: StackSegment): boolean => !segment.simulated)).toBe(true);
    });

    it('classe fora da ordem vai para o topo e valor zero não vira segmento', () => {
        const slot: BarSlot = {
            id: 'x',
            center: 500,
            width: 60,
            simulated: true,
            values: stackValues([
                { classId: null, valueMinor: 100 },
                { classId: 'a', valueMinor: 300 },
                { classId: 'b', valueMinor: 0 }
            ])
        };
        const segments: readonly StackSegment[] = stackSegments([slot], new Map<string, number>([['a', 0]]), 400);

        expect(segments.map((segment: StackSegment): string => segment.seriesKey)).toEqual(['a', 'none']);
        expect(segments[0]?.x).toBe(470);
        expect(segments[1]?.y).toBe(0);
        expect(segments[1]?.simulated).toBe(true);
        expect(barWidth(0)).toBe(600);
    });
});

describe('flowBars', () => {
    it('empilha o positivo para cima e o negativo para baixo do zero', () => {
        const points: EvolutionPoint[] = [{ ...(evolutionPoints()[1] as EvolutionPoint), contributionMinor: 300, appreciationMinor: -100 }];
        const scale: ReturnType<typeof flowScale> = flowScale(points);
        expect(scale).toEqual({ up: 300, down: 100 });
        expect(zeroLine(scale)).toBe(PLOT_HEIGHT * 0.75);
        const bars: readonly FlowBar[] = flowBars(points);
        expect(bars.map((bar: FlowBar): string => bar.kind)).toEqual(['contribution', 'appreciation']);
        expect(bars[0]?.y).toBe(0);
        expect(bars[1]?.y).toBe(PLOT_HEIGHT * 0.75);
    });

    it('sem fluxo nenhum não desenha barra', () => {
        const points: EvolutionPoint[] = [{ ...(evolutionPoints()[0] as EvolutionPoint) }];
        expect(flowScale(points)).toEqual({ up: 1, down: 0 });
        expect(flowBars(points)).toEqual([]);
    });
});
