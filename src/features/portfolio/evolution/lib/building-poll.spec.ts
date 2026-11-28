import { describe, expect, it } from 'vitest';
import { buildingPollDelay } from './building-poll';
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
