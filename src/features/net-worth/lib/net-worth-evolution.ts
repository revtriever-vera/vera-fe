import { niceCeiling, xAt, yInRange } from '@/shared/lib/chart-scale';
import { NET_WORTH_SIDE, type NetWorthChange, type NetWorthHistory, type NetWorthHistoryPoint } from '../types';

export const TODAY_ROW_KEY: string = 'today';

export interface EvolutionRow {
    readonly key: string;
    readonly month: string | null;
    readonly haveMinor: number | null;
    readonly oweMinor: number;
    readonly netMinor: number | null;
    readonly estimated: boolean;
    readonly added: readonly NetWorthChange[];
    readonly ended: readonly NetWorthChange[];
}

export interface PeriodChange {
    readonly fromMonth: string;
    readonly deltaMinor: number;
    readonly addedMinor: number;
    readonly hasAdded: boolean;
    readonly estimated: boolean;
}

export interface NetRange {
    readonly min: number;
    readonly max: number;
}

export interface NetSegment {
    readonly estimated: boolean;
    readonly d: string;
}

type Coordinate = readonly [number, number];

export function hasNet(row: EvolutionRow | undefined): row is EvolutionRow & { readonly netMinor: number } {
    return row !== undefined && row.netMinor !== null;
}

function pointRow(point: NetWorthHistoryPoint): EvolutionRow {
    return {
        key: point.month,
        month: point.month,
        haveMinor: point.investmentsMinor === null ? null : point.investmentsMinor + point.assetsMinor,
        oweMinor: point.debtsMinor,
        netMinor: point.netMinor,
        estimated: point.investmentsEstimated,
        added: point.added,
        ended: point.ended
    };
}

export function evolutionRows(history: NetWorthHistory): readonly EvolutionRow[] {
    const current: NetWorthHistory['current'] = history.current;
    return [
        ...history.points.map(pointRow),
        {
            key: TODAY_ROW_KEY,
            month: null,
            haveMinor: current.investmentsMinor + current.assetsMinor,
            oweMinor: current.debtsMinor,
            netMinor: current.netMinor,
            estimated: current.investmentsEstimated,
            added: current.added,
            ended: current.ended
        }
    ];
}

export function signedValue(change: NetWorthChange): number {
    return change.side === NET_WORTH_SIDE.debt ? -change.valueMinor : change.valueMinor;
}

export function periodChange(history: NetWorthHistory): PeriodChange | null {
    const start: number = history.points.findIndex((point: NetWorthHistoryPoint): boolean => point.netMinor !== null);
    const first: NetWorthHistoryPoint | undefined = history.points[start];
    const startNet: number | undefined = first?.netMinor ?? undefined;
    if (startNet === undefined || first === undefined) {
        return null;
    }
    const later: readonly NetWorthChange[] = [
        ...history.points.slice(start + 1).flatMap((point: NetWorthHistoryPoint): readonly NetWorthChange[] => point.added),
        ...history.current.added
    ];
    return {
        fromMonth: first.month,
        deltaMinor: history.current.netMinor - startNet,
        addedMinor: later.reduce((total: number, change: NetWorthChange): number => total + signedValue(change), 0),
        hasAdded: later.length > 0,
        estimated: first.investmentsEstimated || history.current.investmentsEstimated
    };
}

export function netRange(rows: readonly EvolutionRow[]): NetRange {
    const values: readonly number[] = rows.flatMap((row: EvolutionRow): readonly number[] => (row.netMinor === null ? [] : [row.netMinor]));
    const highest: number = Math.max(0, ...values);
    const lowest: number = Math.min(0, ...values);
    const min: number = lowest < 0 ? -niceCeiling(-lowest) : 0;
    const max: number = highest > 0 || min === 0 ? niceCeiling(highest) : 0;
    return { min, max };
}

export function coordinateOf(rows: readonly EvolutionRow[], index: number, range: NetRange): Coordinate {
    const value: number = rows[index]?.netMinor ?? range.min;
    return [xAt(index, rows.length), yInRange(value, range.min, range.max)];
}

function pathOf(coordinates: readonly Coordinate[]): string {
    return coordinates.map(([x, y]: Coordinate, index: number): string => `${index === 0 ? 'M' : 'L'}${String(x)},${String(y)}`).join(' ');
}

interface Run {
    readonly estimated: boolean;
    readonly end: number;
    readonly coordinates: Coordinate[];
}

export function netSegments(rows: readonly EvolutionRow[], range: NetRange): readonly NetSegment[] {
    const runs: Run[] = [];
    rows.forEach((row: EvolutionRow, index: number): void => {
        const previous: EvolutionRow | undefined = rows[index - 1];
        if (!hasNet(previous) || !hasNet(row)) {
            return;
        }
        const estimated: boolean = previous.estimated || row.estimated;
        const target: Coordinate = coordinateOf(rows, index, range);
        const last: Run | undefined = runs.at(-1);
        if (last?.end === index - 1 && last.estimated === estimated) {
            last.coordinates.push(target);
            runs[runs.length - 1] = { ...last, end: index };
            return;
        }
        runs.push({ estimated, end: index, coordinates: [coordinateOf(rows, index - 1, range), target] });
    });
    return runs.map((run: Run): NetSegment => ({ estimated: run.estimated, d: pathOf(run.coordinates) }));
}

export function isolatedIndexes(rows: readonly EvolutionRow[]): readonly number[] {
    return rows.flatMap((row: EvolutionRow, index: number): readonly number[] => {
        const alone: boolean = !hasNet(rows[index - 1]) && !hasNet(rows[index + 1]);
        return hasNet(row) && alone ? [index] : [];
    });
}

export function changedIndexes(rows: readonly EvolutionRow[]): readonly number[] {
    return rows.flatMap((row: EvolutionRow, index: number): readonly number[] =>
        hasNet(row) && row.added.length + row.ended.length > 0 ? [index] : []
    );
}

export function historySince(history: NetWorthHistory, fromMonth: string | undefined): NetWorthHistory {
    if (fromMonth === undefined) {
        return history;
    }
    return { ...history, points: history.points.filter((point: NetWorthHistoryPoint): boolean => point.month >= fromMonth) };
}
