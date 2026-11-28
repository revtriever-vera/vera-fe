import { describe, expect, it } from 'vitest';
import { evolutionPoints, readyEvolution } from '../../../../../test/fixtures/evolution';
import type { EvolutionPoint, EvolutionRankingRow } from '../types';
import { classSeries, NO_CLASS, valuesByClass } from './evolution-series';
import { clampIndex, contributionRows, edgesEstimated, historyQuality, rankingGroups, windowEstimated } from './evolution-view-model';

const EMPTY_ROW: EvolutionRankingRow = {
    classId: 'class-empty',
    startMinor: 0,
    endMinor: 0,
    variationMinor: 0,
    contributionMinor: 0,
    appreciationMinor: 0,
    startShareBps: 0,
    endShareBps: 0
};

describe('rankingGroups', () => {
    it('divide entre as que mais e as que menos cresceram, sem as classes vazias', () => {
        const groups: ReturnType<typeof rankingGroups> = rankingGroups([...readyEvolution().ranking, EMPTY_ROW]);
        expect(groups.top.map((row: EvolutionRankingRow): string | null => row.classId)).toEqual(['class-acoes-br']);
        expect(groups.bottom.map((row: EvolutionRankingRow): string | null => row.classId)).toEqual(['class-rf-pos']);
        expect(groups.topGrew).toBe(true);
    });

    it('quando nenhuma classe cresceu, avisa para trocar os títulos', () => {
        const rows: EvolutionRankingRow[] = [{ ...EMPTY_ROW, classId: 'a', startMinor: 10, variationMinor: -1 }];
        expect(rankingGroups(rows).topGrew).toBe(false);
    });

    it('as que menos cresceram vêm da pior para a melhor', () => {
        const rows: EvolutionRankingRow[] = [1, 2, 3, 4].map((n: number): EvolutionRankingRow => ({
            ...EMPTY_ROW,
            classId: `c${String(n)}`,
            endMinor: 10 - n
        }));
        expect(rankingGroups(rows).bottom.map((row: EvolutionRankingRow): string | null => row.classId)).toEqual(['c4', 'c3']);
    });
});

describe('qualidade do histórico', () => {
    it('conta os meses estimados e avisa dos ativos sem preço', () => {
        expect(historyQuality(evolutionPoints())).toEqual({ estimatedMonths: 1, hasMissing: true });
        expect(windowEstimated(evolutionPoints())).toBe(true);
        expect(edgesEstimated(evolutionPoints())).toBe(false);
        expect(edgesEstimated(evolutionPoints().slice(1))).toBe(true);
        expect(edgesEstimated([])).toBe(false);
    });
});

describe('contributionRows', () => {
    it('tira as classes sem aporte e põe o maior primeiro', () => {
        const rows: ReturnType<typeof contributionRows> = contributionRows([
            { classId: 'a', contributionMinor: 10 },
            { classId: 'b', contributionMinor: 0 },
            { classId: 'c', contributionMinor: 50 }
        ]);
        expect(rows.map((row: { classId: string | null }): string | null => row.classId)).toEqual(['c', 'a']);
    });
});

describe('clampIndex', () => {
    it('o padrão é o último ponto e o índice fica dentro da série', () => {
        expect(clampIndex(null, 4)).toBe(3);
        expect(clampIndex(9, 4)).toBe(3);
        expect(clampIndex(1, 4)).toBe(1);
        expect(clampIndex(null, 0)).toBe(0);
    });
});

describe('classSeries', () => {
    it('acrescenta "sem classe" só quando algum valor cai nele, e cor desconhecida vira a neutra', () => {
        const evolution: ReturnType<typeof readyEvolution> = readyEvolution();
        expect(classSeries(evolution).map((item: { key: string }): string => item.key)).toEqual(['class-rf-pos', 'class-acoes-br']);
        const point: EvolutionPoint = {
            ...(evolution.points[0] as EvolutionPoint),
            byClass: [{ classId: null, valueMinor: 5, shareBps: 10000 }]
        };
        const odd: ReturnType<typeof readyEvolution> = readyEvolution({
            points: [point],
            classes: [{ ...(evolution.classes[0] as (typeof evolution.classes)[number]), colorKey: 'nope' }]
        });
        const series: ReturnType<typeof classSeries> = classSeries(odd);
        expect(series.map((item: { key: string }): string => item.key)).toEqual(['class-rf-pos', NO_CLASS]);
        expect(series[0]?.colorKey).toBe('c12');
        expect(valuesByClass(point).get(NO_CLASS)?.valueMinor).toBe(5);
    });
});
