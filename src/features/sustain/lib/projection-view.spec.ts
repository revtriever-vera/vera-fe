import { describe, expect, it } from 'vitest';
import { readySustain, sustainProjection, unavailableProjection } from '../../../../test/fixtures/sustain';
import { headlineKey, isContributionInRange, readProjection } from './projection-view';

const NO_CONTRIBUTION: { monthlyMinor: number; source: 'none'; months: null } = { monthlyMinor: 0, source: 'none', months: null };

describe('leitura da projeção', () => {
    it('ignora a projeção indisponível e a resposta sem o bloco', () => {
        expect(readProjection(readySustain({ projection: unavailableProjection() }))).toBeNull();
        expect(readProjection(undefined)).toBeNull();
        expect(readProjection({ ...readySustain(), projection: null })).toBeNull();
    });

    it('escolhe a frase pelo estado e pelo aporte', () => {
        expect(headlineKey(sustainProjection())).toBe('projection.ready');
        expect(headlineKey(sustainProjection({ contribution: NO_CONTRIBUTION }))).toBe('projection.noContribution');
        expect(headlineKey(sustainProjection({ state: 'already' }))).toBe('projection.already');
        expect(headlineKey(sustainProjection({ state: 'beyond_horizon' }))).toBe('projection.beyond');
        expect(headlineKey(sustainProjection({ state: 'beyond_horizon', contribution: NO_CONTRIBUTION }))).toBe(
            'projection.beyondNoContribution'
        );
    });

    it('aceita de zero a um milhão de reais', () => {
        expect(isContributionInRange(0)).toBe(true);
        expect(isContributionInRange(100_000_000)).toBe(true);
        expect(isContributionInRange(100_000_001)).toBe(false);
    });
});
