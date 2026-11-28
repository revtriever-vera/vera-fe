import { EVOLUTION_STATUS, type Evolution } from '../types';

const FIRST_DELAY_MS: number = 4000;
const MAX_DELAY_MS: number = 30000;

export function buildingPollDelay(data: Evolution | undefined, updates: number): number | false {
    if (data?.status !== EVOLUTION_STATUS.building) {
        return false;
    }
    const exponent: number = Math.max(0, updates - 1);
    return Math.min(MAX_DELAY_MS, FIRST_DELAY_MS * 2 ** exponent);
}
