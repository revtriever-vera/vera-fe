import { niceCeiling, PLOT_HEIGHT, PLOT_WIDTH, slotCenter, xAt, yAt } from '@/shared/lib/chart-scale';
import { isEstimated, seriesKey, type ClassSeries } from './evolution-series';
import type { ClassValue, EvolutionPoint } from '../types';

const BAR_SHARE: number = 0.6;
const STACK_GAP: number = 4;

export interface LineRun {
    readonly estimated: boolean;
    readonly d: string;
}

export interface FlowBar {
    readonly key: string;
    readonly kind: 'contribution' | 'appreciation';
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}

function pathOf(coordinates: readonly (readonly [number, number])[]): string {
    return coordinates
        .map(([x, y]: readonly [number, number], index: number): string => `${index === 0 ? 'M' : 'L'}${String(x)},${String(y)}`)
        .join(' ');
}

export function valueCeiling(points: readonly EvolutionPoint[]): number {
    return niceCeiling(Math.max(0, ...points.map((point: EvolutionPoint): number => point.totalMinor)));
}

export function lineRuns(points: readonly EvolutionPoint[], max: number): readonly LineRun[] {
    const runs: { estimated: boolean; coordinates: (readonly [number, number])[] }[] = [];
    points.forEach((point: EvolutionPoint, index: number): void => {
        const coordinate: readonly [number, number] = [xAt(index, points.length), yAt(point.totalMinor, max)];
        const previous: EvolutionPoint | undefined = points[index - 1];
        if (previous === undefined) {
            runs.push({ estimated: isEstimated(point), coordinates: [coordinate] });
            return;
        }
        const estimated: boolean = isEstimated(previous) || isEstimated(point);
        const last: { estimated: boolean; coordinates: (readonly [number, number])[] } | undefined = runs.at(-1);
        if (last !== undefined && (last.estimated === estimated || last.coordinates.length === 1)) {
            last.estimated = estimated;
            last.coordinates.push(coordinate);
            return;
        }
        const start: readonly [number, number] = last?.coordinates.at(-1) ?? coordinate;
        runs.push({ estimated, coordinates: [start, coordinate] });
    });
    return runs.map((run: { estimated: boolean; coordinates: (readonly [number, number])[] }): LineRun => ({
        estimated: run.estimated,
        d: pathOf(run.coordinates)
    }));
}

export interface StackValue {
    readonly key: string;
    readonly valueMinor: number;
}

export interface BarSlot {
    readonly id: string;
    readonly center: number;
    readonly width: number;
    readonly simulated: boolean;
    readonly values: readonly StackValue[];
}

export interface StackSegment {
    readonly key: string;
    readonly seriesKey: string;
    readonly simulated: boolean;
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}

export function barWidth(count: number): number {
    return (PLOT_WIDTH / Math.max(1, count)) * BAR_SHARE;
}

export function stackValues(byClass: readonly Pick<ClassValue, 'classId' | 'valueMinor'>[]): readonly StackValue[] {
    return byClass.map((value: Pick<ClassValue, 'classId' | 'valueMinor'>): StackValue => ({
        key: seriesKey(value.classId),
        valueMinor: value.valueMinor
    }));
}

export function monthSlots(points: readonly EvolutionPoint[]): readonly BarSlot[] {
    return points.map((point: EvolutionPoint, index: number): BarSlot => ({
        id: String(index),
        center: slotCenter(index, points.length),
        width: barWidth(points.length),
        simulated: false,
        values: stackValues(point.byClass)
    }));
}

function stackedTotal(slot: BarSlot): number {
    return slot.values.reduce((total: number, value: StackValue): number => total + Math.max(0, value.valueMinor), 0);
}

export function stackCeiling(slots: readonly BarSlot[], extra: readonly number[]): number {
    return niceCeiling(Math.max(0, ...slots.map(stackedTotal), ...extra));
}

export function seriesOrder(series: readonly ClassSeries[]): ReadonlyMap<string, number> {
    return new Map<string, number>(series.map((item: ClassSeries, index: number): [string, number] => [item.key, index]));
}

function stackOf(slot: BarSlot, order: ReadonlyMap<string, number>, max: number): readonly StackSegment[] {
    const rank: (key: string) => number = (key: string): number => order.get(key) ?? order.size;
    const sorted: readonly StackValue[] = slot.values
        .filter((value: StackValue): boolean => value.valueMinor > 0)
        .sort((left: StackValue, right: StackValue): number => rank(left.key) - rank(right.key));
    let offset: number = 0;
    return sorted.map((value: StackValue, index: number): StackSegment => {
        const full: number = (value.valueMinor / max) * PLOT_HEIGHT;
        const gap: number = index === 0 ? 0 : STACK_GAP;
        const y: number = PLOT_HEIGHT - offset - full;
        offset += full;
        return {
            key: `${slot.id}-${value.key}`,
            seriesKey: value.key,
            simulated: slot.simulated,
            x: slot.center - slot.width / 2,
            y,
            width: slot.width,
            height: Math.max(0, full - gap)
        };
    });
}

export function stackSegments(slots: readonly BarSlot[], order: ReadonlyMap<string, number>, max: number): readonly StackSegment[] {
    return slots.flatMap((slot: BarSlot): readonly StackSegment[] => stackOf(slot, order, max));
}

export interface FlowScale {
    readonly up: number;
    readonly down: number;
}

function sumWhere(values: readonly number[], positive: boolean): number {
    return values
        .filter((value: number): boolean => (positive ? value > 0 : value < 0))
        .reduce((total: number, value: number): number => total + Math.abs(value), 0);
}

export function flowScale(points: readonly EvolutionPoint[]): FlowScale {
    const flows: readonly (readonly number[])[] = points.map((point: EvolutionPoint): readonly number[] => [
        point.contributionMinor,
        point.appreciationMinor
    ]);
    const up: number = Math.max(0, ...flows.map((pair: readonly number[]): number => sumWhere(pair, true)));
    const down: number = Math.max(0, ...flows.map((pair: readonly number[]): number => sumWhere(pair, false)));
    if (up + down === 0) {
        return { up: 1, down: 0 };
    }
    return { up: up === 0 ? 0 : niceCeiling(up), down: down === 0 ? 0 : niceCeiling(down) };
}

export function zeroLine(scale: FlowScale): number {
    return (scale.up / (scale.up + scale.down)) * PLOT_HEIGHT;
}

function barsOf(point: EvolutionPoint, index: number, count: number, scale: FlowScale): readonly FlowBar[] {
    const unit: number = PLOT_HEIGHT / (scale.up + scale.down);
    const width: number = (PLOT_WIDTH / Math.max(1, count)) * BAR_SHARE;
    const x: number = slotCenter(index, count) - width / 2;
    const base: number = zeroLine(scale);
    const offsets: { up: number; down: number } = { up: 0, down: 0 };
    const entries: readonly (readonly ['contribution' | 'appreciation', number])[] = [
        ['contribution', point.contributionMinor],
        ['appreciation', point.appreciationMinor]
    ];
    return entries
        .filter(([, value]: readonly ['contribution' | 'appreciation', number]): boolean => value !== 0)
        .map(([kind, value]: readonly ['contribution' | 'appreciation', number]): FlowBar => {
            const positive: boolean = value > 0;
            const side: 'up' | 'down' = positive ? 'up' : 'down';
            const full: number = Math.abs(value) * unit;
            const gap: number = offsets[side] > 0 ? STACK_GAP : 0;
            const height: number = Math.max(0, full - gap);
            const y: number = positive ? base - offsets.up - full : base + offsets.down + gap;
            offsets[side] += full;
            return { key: `${String(index)}-${kind}`, kind, x, y, width, height };
        });
}

export function flowBars(points: readonly EvolutionPoint[]): readonly FlowBar[] {
    const scale: FlowScale = flowScale(points);
    return points.flatMap((point: EvolutionPoint, index: number): readonly FlowBar[] => barsOf(point, index, points.length, scale));
}
