import { niceCeiling, PLOT_HEIGHT, PLOT_WIDTH, slotCenter, xAt, yAt } from '@/shared/lib/chart-scale';
import { isEstimated, valuesByClass, type ClassSeries } from './evolution-series';
import type { AreaMode, ClassValue, EvolutionPoint } from '../types';

const BPS_TOTAL: number = 10000;
const BAR_SHARE: number = 0.6;
const STACK_GAP: number = 4;

export interface LineRun {
    readonly estimated: boolean;
    readonly d: string;
}

export interface AreaLayer {
    readonly key: string;
    readonly d: string;
    readonly top: string;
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

function layerValue(value: ClassValue | undefined, mode: AreaMode): number {
    if (value === undefined) {
        return 0;
    }
    return mode === 'share' ? value.shareBps : value.valueMinor;
}

function stackedTops(points: readonly EvolutionPoint[], series: readonly ClassSeries[], mode: AreaMode): readonly (readonly number[])[] {
    return points.map((point: EvolutionPoint): readonly number[] => {
        const values: ReadonlyMap<string, ClassValue> = valuesByClass(point);
        let running: number = 0;
        return series.map((item: ClassSeries): number => {
            running += Math.max(0, layerValue(values.get(item.key), mode));
            return running;
        });
    });
}

export function areaCeiling(points: readonly EvolutionPoint[], mode: AreaMode): number {
    return mode === 'share' ? BPS_TOTAL : valueCeiling(points);
}

export function areaLayers(points: readonly EvolutionPoint[], series: readonly ClassSeries[], mode: AreaMode): readonly AreaLayer[] {
    const source: readonly EvolutionPoint[] = points.length === 1 ? [points[0] as EvolutionPoint, points[0] as EvolutionPoint] : points;
    const tops: readonly (readonly number[])[] = stackedTops(source, series, mode);
    const max: number = areaCeiling(points, mode);
    return series.map((item: ClassSeries, layer: number): AreaLayer => {
        const upper: (readonly [number, number])[] = tops.map((row: readonly number[], index: number): readonly [number, number] => [
            xAt(index, source.length),
            yAt(row[layer] ?? 0, max)
        ]);
        const lower: (readonly [number, number])[] = tops
            .map((row: readonly number[], index: number): readonly [number, number] => [
                xAt(index, source.length),
                yAt(layer === 0 ? 0 : (row[layer - 1] ?? 0), max)
            ])
            .reverse();
        return { key: item.key, d: `${pathOf([...upper, ...lower])} Z`, top: pathOf(upper) };
    });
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
