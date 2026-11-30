import { EVOLUTION_STATUS, SIMULATION_STATUS, type Evolution } from '../types';
import { simulationOf } from './simulation';

const FIRST_DELAY_MS: number = 4000;
const MAX_DELAY_MS: number = 30000;
const MAX_SIMULATION_UPDATES: number = 8;

function backoff(updates: number): number {
    const exponent: number = Math.max(0, updates - 1);
    return Math.min(MAX_DELAY_MS, FIRST_DELAY_MS * 2 ** exponent);
}

function simulationBuilding(data: Evolution, updates: number): boolean {
    return simulationOf(data)?.status === SIMULATION_STATUS.building && updates <= MAX_SIMULATION_UPDATES;
}

export function buildingPollDelay(data: Evolution | undefined, updates: number): number | false {
    if (data === undefined) {
        return false;
    }
    if (data.status === EVOLUTION_STATUS.building || simulationBuilding(data, updates)) {
        return backoff(updates);
    }
    return false;
}
