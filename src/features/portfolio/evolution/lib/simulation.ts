import { PLOT_WIDTH, yInRange } from '@/shared/lib/chart-scale';
import {
    EVOLUTION_STATUS,
    FULL_COVERAGE_BPS,
    POINT_KIND,
    SIMULATION_POINT_KIND,
    SIMULATION_STATUS,
    type Evolution,
    type EvolutionPoint,
    type Simulation,
    type SimulationPoint
} from '../types';
import { dateRatio } from './month-ticks';

const PAD_SHARE: number = 0.1;
const MIN_PAD_SHARE: number = 0.01;

export type StopKind = 'week' | 'real' | 'today';

export const STOP_KIND: { readonly week: 'week'; readonly real: 'real'; readonly today: 'today' } = {
    week: 'week',
    real: 'real',
    today: 'today'
};

export interface SimulationStop {
    readonly kind: StopKind;
    readonly date: string;
    readonly ratio: number;
    readonly simulated: SimulationPoint | null;
    readonly real: EvolutionPoint | null;
}

export interface ValueRange {
    readonly min: number;
    readonly max: number;
}

export function simulationOf(evolution: Evolution): Simulation | null {
    const simulation: Simulation | null | undefined = evolution.simulation;
    return simulation ?? null;
}

export function readySimulation(evolution: Evolution | undefined): Simulation | null {
    if (evolution === undefined || evolution.status === EVOLUTION_STATUS.building) {
        return null;
    }
    const simulation: Simulation | null = simulationOf(evolution);
    return simulation?.status === SIMULATION_STATUS.ready && simulation.points.length > 0 ? simulation : null;
}

export function isPartial(simulation: Simulation): boolean {
    return simulation.coverageBps < FULL_COVERAGE_BPS;
}

function weekStops(simulation: Simulation): readonly SimulationStop[] {
    return simulation.points
        .filter((point: SimulationPoint): boolean => point.kind === SIMULATION_POINT_KIND.week)
        .map((point: SimulationPoint): SimulationStop => ({
            kind: STOP_KIND.week,
            date: point.date,
            ratio: dateRatio(point.date, simulation),
            simulated: point,
            real: null
        }));
}

function realStops(points: readonly EvolutionPoint[], simulation: Simulation): readonly SimulationStop[] {
    return points
        .filter(
            (point: EvolutionPoint): boolean =>
                point.kind === POINT_KIND.month && point.date >= simulation.fromDate && point.date <= simulation.toDate
        )
        .map((point: EvolutionPoint): SimulationStop => ({
            kind: STOP_KIND.real,
            date: point.date,
            ratio: dateRatio(point.date, simulation),
            simulated: null,
            real: point
        }));
}

function todayStop(points: readonly EvolutionPoint[], simulation: Simulation): readonly SimulationStop[] {
    const simulated: SimulationPoint | undefined = simulation.points.find(
        (point: SimulationPoint): boolean => point.kind === SIMULATION_POINT_KIND.today
    );
    const real: EvolutionPoint | undefined = points.find((point: EvolutionPoint): boolean => point.kind === POINT_KIND.today);
    if (simulated === undefined && real === undefined) {
        return [];
    }
    return [{ kind: STOP_KIND.today, date: simulation.toDate, ratio: 1, simulated: simulated ?? null, real: real ?? null }];
}

export function simulationStops(evolution: Evolution, simulation: Simulation): readonly SimulationStop[] {
    const dated: readonly SimulationStop[] = [...weekStops(simulation), ...realStops(evolution.points, simulation)].sort(
        (left: SimulationStop, right: SimulationStop): number => left.ratio - right.ratio
    );
    return [...dated, ...todayStop(evolution.points, simulation)];
}

function stopValues(stop: SimulationStop): readonly number[] {
    return [stop.simulated?.totalMinor, stop.real?.totalMinor].filter((value: number | undefined): value is number => value !== undefined);
}

export function valueRange(stops: readonly SimulationStop[]): ValueRange {
    const values: readonly number[] = stops.flatMap(stopValues);
    const low: number = Math.min(...values, Number.POSITIVE_INFINITY);
    const high: number = Math.max(...values, 0);
    if (!Number.isFinite(low)) {
        return { min: 0, max: 1 };
    }
    const pad: number = Math.max((high - low) * PAD_SHARE, high * MIN_PAD_SHARE, 1);
    return { min: Math.max(0, low - pad), max: high + pad };
}

export function simulatedPath(stops: readonly SimulationStop[], range: ValueRange): string {
    return stops
        .flatMap((stop: SimulationStop): readonly string[] => {
            if (stop.simulated === null) {
                return [];
            }
            return [`${String(stop.ratio * PLOT_WIDTH)},${String(yInRange(stop.simulated.totalMinor, range.min, range.max))}`];
        })
        .map((coordinate: string, index: number): string => `${index === 0 ? 'M' : 'L'}${coordinate}`)
        .join(' ');
}

export function nearestStop(ratio: number, stops: readonly SimulationStop[]): number {
    let best: number = 0;
    stops.forEach((stop: SimulationStop, index: number): void => {
        const current: SimulationStop | undefined = stops[best];
        if (current !== undefined && Math.abs(stop.ratio - ratio) < Math.abs(current.ratio - ratio)) {
            best = index;
        }
    });
    return best;
}
