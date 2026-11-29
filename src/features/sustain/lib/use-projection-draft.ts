import { useState } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useDebouncedValue } from '@/shared/lib/use-debounced-value';
import { useSustainSimulation } from '../api/use-sustain-simulation.query';
import type { Sustain, SustainProjection } from '../types';
import { contributionMinor, isContributionInRange, readProjection } from './projection-view';

const SIMULATION_DELAY_MS: number = 400;

export interface ProjectionDraft {
    readonly base: SustainProjection;
    readonly shown: SustainProjection;
    readonly touched: boolean;
    readonly value: number | null;
    readonly candidate: number | null;
    readonly tooHigh: boolean;
    readonly pending: boolean;
    readonly failed: boolean;
    readonly change: (minor: number | null) => void;
    readonly reset: () => void;
}

function candidateOf(draft: number | null | undefined, baseMinor: number): number | null {
    if (draft === undefined || draft === null || draft === baseMinor || !isContributionInRange(draft)) {
        return null;
    }
    return draft;
}

function fieldValue(draft: number | null | undefined, base: SustainProjection): number | null {
    if (draft !== undefined) {
        return draft;
    }
    return contributionMinor(base) === 0 ? null : contributionMinor(base);
}

interface SimulationState {
    readonly simulated: SustainProjection | null;
    readonly pending: boolean;
    readonly failed: boolean;
}

function useSimulation(candidate: number | null): SimulationState {
    const debounced: number | null = useDebouncedValue<number | null>(candidate, SIMULATION_DELAY_MS);
    const query: UseQueryResult<Sustain> = useSustainSimulation(candidate === null ? null : debounced);
    if (candidate === null) {
        return { simulated: null, pending: false, failed: false };
    }
    const settled: boolean = debounced === candidate;
    return { simulated: readProjection(query.data), pending: !settled || query.isFetching, failed: settled && query.isError };
}

function isTooHigh(draft: number | null | undefined): boolean {
    return draft !== undefined && draft !== null && !isContributionInRange(draft);
}

export function useProjectionDraft(base: SustainProjection | null): ProjectionDraft | null {
    const [draft, setDraft] = useState<number | null | undefined>(undefined);
    const candidate: number | null = base === null ? null : candidateOf(draft, contributionMinor(base));
    const simulation: SimulationState = useSimulation(candidate);
    if (base === null) {
        return null;
    }
    return {
        base,
        shown: simulation.simulated ?? base,
        touched: draft !== undefined,
        value: fieldValue(draft, base),
        candidate,
        tooHigh: isTooHigh(draft),
        pending: simulation.pending,
        failed: simulation.failed,
        change: setDraft,
        reset: (): void => {
            setDraft(undefined);
        }
    };
}
