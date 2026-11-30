import { PLOT_WIDTH } from '@/shared/lib/chart-scale';
import { barWidth, stackValues, type BarSlot, type StackValue } from './evolution-paths';
import { classSeries, NO_CLASS, type ClassSeries } from './evolution-series';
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
import { dateRatio, type DateWindow } from './month-ticks';

const HALF_SLOT: number = 0.5;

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

const WEEK_DAYS: number = 7;
const DAY_MS: number = 86_400_000;

export function displayWindow(simulation: Simulation): DateWindow {
    const weeks: readonly string[] = simulation.points
        .filter((point: SimulationPoint): boolean => point.kind === SIMULATION_POINT_KIND.week)
        .map((point: SimulationPoint): string => point.date)
        .sort((left: string, right: string): number => left.localeCompare(right));
    const last: string | undefined = weeks.at(-1);
    if (last === undefined) {
        return { fromDate: simulation.fromDate, toDate: simulation.toDate };
    }
    const next: string = new Date(Date.parse(`${last}T00:00:00Z`) + WEEK_DAYS * DAY_MS).toISOString().slice(0, 10);
    return { fromDate: simulation.fromDate, toDate: next };
}

function weekStops(simulation: Simulation): readonly SimulationStop[] {
    return simulation.points
        .filter((point: SimulationPoint): boolean => point.kind === SIMULATION_POINT_KIND.week)
        .map((point: SimulationPoint): SimulationStop => ({
            kind: STOP_KIND.week,
            date: point.date,
            ratio: dateRatio(point.date, displayWindow(simulation)),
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
            ratio: dateRatio(point.date, displayWindow(simulation)),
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

export function barCount(stops: readonly SimulationStop[]): number {
    return stops.filter((stop: SimulationStop): boolean => stop.kind !== STOP_KIND.real).length;
}

export function slotRatio(ratio: number, slots: number): number {
    const half: number = HALF_SLOT / Math.max(1, slots);
    return half + ratio * (1 - 2 * half);
}

export function insetStops(stops: readonly SimulationStop[]): readonly SimulationStop[] {
    const slots: number = barCount(stops);
    return stops.map((stop: SimulationStop): SimulationStop => ({ ...stop, ratio: slotRatio(stop.ratio, slots) }));
}

function slotValues(stop: SimulationStop): readonly StackValue[] {
    if (stop.kind === STOP_KIND.today && stop.real !== null) {
        return stackValues(stop.real.byClass);
    }
    return stackValues(stop.simulated?.byClass ?? []);
}

export function simulationSlots(stops: readonly SimulationStop[]): readonly BarSlot[] {
    const width: number = barWidth(barCount(stops));
    return stops
        .filter((stop: SimulationStop): boolean => stop.kind !== STOP_KIND.real)
        .map((stop: SimulationStop): BarSlot => ({
            id: `${stop.kind}-${stop.date}`,
            center: stop.ratio * PLOT_WIDTH,
            width,
            simulated: stop.kind === STOP_KIND.week,
            values: slotValues(stop)
        }));
}

export function realTotals(stops: readonly SimulationStop[]): readonly number[] {
    return stops.flatMap((stop: SimulationStop): readonly number[] => (stop.real === null ? [] : [stop.real.totalMinor]));
}

function hasSimulatedUnclassified(simulation: Simulation): boolean {
    return simulation.points.some((point: SimulationPoint): boolean =>
        point.byClass.some((value: SimulationPoint['byClass'][number]): boolean => value.classId === null && value.valueMinor !== 0)
    );
}

export function simulationSeries(evolution: Evolution, simulation: Simulation): readonly ClassSeries[] {
    const known: readonly ClassSeries[] = classSeries(evolution);
    if (known.some((item: ClassSeries): boolean => item.key === NO_CLASS) || !hasSimulatedUnclassified(simulation)) {
        return known;
    }
    return [...known, { key: NO_CLASS, classId: null, systemKey: null, name: null, colorKey: null }];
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
