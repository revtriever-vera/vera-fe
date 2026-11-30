import { describe, expect, it } from 'vitest';
import { buildingPollDelay } from './building-poll';
import { simulatedEvolution } from '../../../../../test/fixtures/evolution';
import { emptyEvolution } from './empty-evolution';

describe('buildingPollDelay', () => {
    it('só consulta de novo enquanto monta', () => {
        expect(buildingPollDelay(undefined, 0)).toBe(false);
        expect(buildingPollDelay({ ...emptyEvolution(), status: 'ready' }, 1)).toBe(false);
        expect(buildingPollDelay(emptyEvolution(), 1)).toBe(false);
    });

    it('espera mais a cada consulta, até 30 segundos', () => {
        const building: ReturnType<typeof emptyEvolution> = { ...emptyEvolution(), status: 'building' };
        expect(buildingPollDelay(building, 1)).toBe(4000);
        expect(buildingPollDelay(building, 2)).toBe(8000);
        expect(buildingPollDelay(building, 3)).toBe(16000);
        expect(buildingPollDelay(building, 9)).toBe(30000);
    });
});

describe('buildingPollDelay com a simulação', () => {
    it('consulta de novo enquanto a simulação monta, até a 8ª vez', () => {
        expect(buildingPollDelay(simulatedEvolution({ status: 'building' }), 1)).toBe(4000);
        expect(buildingPollDelay(simulatedEvolution({ status: 'building' }), 8)).toBe(30000);
        expect(buildingPollDelay(simulatedEvolution({ status: 'building' }), 9)).toBe(false);
        expect(buildingPollDelay(simulatedEvolution(), 1)).toBe(false);
    });
});
