import { describe, expect, it } from 'vitest';
import { evolutionPoints, readyEvolution } from '../../../../../test/fixtures/evolution';
import type { EvolutionPoint } from '../types';
import { PLOT_HEIGHT } from '@/shared/lib/chart-scale';
import { areaCeiling, areaLayers, flowBars, flowScale, lineRuns, valueCeiling, zeroLine, type FlowBar } from './evolution-paths';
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

describe('areaLayers', () => {
    it('uma camada por classe, fechada, em valor ou participação', () => {
        const evolution: ReturnType<typeof readyEvolution> = readyEvolution();
        const layers: ReturnType<typeof areaLayers> = areaLayers(evolution.points, classSeries(evolution), 'value');
        expect(layers).toHaveLength(2);
        expect(layers[0]?.d.endsWith('Z')).toBe(true);
        expect(areaCeiling(evolution.points, 'share')).toBe(10000);
        expect(areaCeiling(evolution.points, 'value')).toBe(15_000_000);
        expect(areaLayers(evolution.points, classSeries(evolution), 'share')[1]?.top).toContain(',0');
    });

    it('um ponto só vira uma faixa de ponta a ponta', () => {
        const evolution: ReturnType<typeof readyEvolution> = readyEvolution();
        const layers: ReturnType<typeof areaLayers> = areaLayers(evolution.points.slice(0, 1), classSeries(evolution), 'value');
        expect(layers[0]?.top.startsWith('M0,')).toBe(true);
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
