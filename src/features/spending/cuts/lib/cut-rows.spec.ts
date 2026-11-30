import { describe, expect, it } from 'vitest';
import type { CutSuggestion, CutsResponse } from '../../types';
import { canonicalCuts } from '../../../../../test/fixtures/spending';
import { belowAverageMinor, cutReason, cutsBeyondExcess, cutTrend, riseBps, sharePercent, splitCutRows, type CutRows } from './cut-rows';

function row(overrides: Partial<CutSuggestion>): CutSuggestion {
    return {
        categoryId: '00000000-0000-4000-8000-000000000001',
        systemKey: 'shopping',
        name: null,
        icon: 'shopping-bag',
        spentMinor: 100000,
        averageMinor: 80000,
        excessMinor: 20000,
        cutMinor: 20000,
        limitMinor: 80000,
        ...overrides
    };
}

describe('splitCutRows', () => {
    it('separa quem tem corte de pelo menos R$ 1 e mede a escala pelo maior gasto', () => {
        const rows: CutRows = splitCutRows([
            row({ cutMinor: 500, spentMinor: 9000 }),
            row({ cutMinor: 99, spentMinor: 12000 }),
            row({ cutMinor: 0 })
        ]);

        expect(rows.withCut).toHaveLength(1);
        expect(rows.rest).toHaveLength(2);
        expect(rows.scaleMinor).toBe(100000);
    });
});

describe('cutTrend e riseBps', () => {
    it('subiu, igual, abaixo e sem média', () => {
        expect(cutTrend(row({}))).toBe('rose');
        expect(riseBps(row({}))).toBe(2500);
        expect(cutTrend(row({ spentMinor: 80000 }))).toBe('same');
        expect(cutTrend(row({ spentMinor: 70000 }))).toBe('below');
        expect(cutTrend(row({ averageMinor: null }))).toBe('noAverage');
        expect(riseBps(row({ averageMinor: null }))).toBeNull();
        expect(riseBps(row({ averageMinor: 0 }))).toBeNull();
    });
});

describe('cutReason', () => {
    it('corte além da alta, corte menor que R$ 1 com alta, sem alta e corte só da alta', () => {
        expect(cutReason(row({ cutMinor: 30000, limitMinor: 70000 }))).toBe('beyondAverage');
        expect(belowAverageMinor(row({ cutMinor: 30000, limitMinor: 70000 }))).toBe(10000);
        expect(cutReason(row({ cutMinor: 50 }))).toBe('tinyCut');
        expect(cutReason(row({ cutMinor: 0, excessMinor: 0 }))).toBe('noCut');
        expect(cutReason(row({}))).toBeNull();
    });
});

describe('cutsBeyondExcess', () => {
    it('só quando a falta passa do total que subiu', () => {
        const base: CutsResponse = canonicalCuts('goal20');

        expect(cutsBeyondExcess(base)).toBe(false);
        expect(cutsBeyondExcess(canonicalCuts('goal35'))).toBe(true);
        expect(cutsBeyondExcess(canonicalCuts('goal60'))).toBe(false);
    });
});

describe('sharePercent', () => {
    it('fica entre 0 e 100 e zera sem escala', () => {
        expect(sharePercent(50, 200)).toBe(25);
        expect(sharePercent(300, 200)).toBe(100);
        expect(sharePercent(50, 0)).toBe(0);
    });
});
