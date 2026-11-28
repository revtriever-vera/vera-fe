import type { ContributionClass, ContributionEvolution, EvolutionPoint } from '../types';

export const TREND_WINDOW_MONTHS: number = 6;
export const STABLE_BELOW_BPS: number = 100;

export type TrendDirection = 'fell' | 'rose' | 'stable';

export interface ShareTrend {
    readonly direction: TrendDirection;
    readonly fromBps: number;
    readonly toBps: number;
    readonly targetBps: number;
    readonly months: number;
    readonly estimated: boolean;
    readonly aboveTarget: boolean;
}

interface TrendWindow {
    readonly fromShares: ReadonlyMap<string | null, number>;
    readonly toShares: ReadonlyMap<string | null, number>;
    readonly months: number;
    readonly estimated: boolean;
}

const MONTHS_PER_YEAR: number = 12;

function monthIndex(date: string): number {
    const year: number = Number(date.slice(0, 4));
    const month: number = Number(date.slice(5, 7));
    return year * MONTHS_PER_YEAR + month;
}

function monthsBetween(from: EvolutionPoint, to: EvolutionPoint): number {
    return monthIndex(to.date) - monthIndex(from.date);
}

function sharesOf(point: EvolutionPoint): ReadonlyMap<string | null, number> {
    return new Map<string | null, number>(
        point.byClass.map((entry: EvolutionPoint['byClass'][number]): [string | null, number] => [entry.classId, entry.shareBps])
    );
}

function trendWindow(evolution: ContributionEvolution): TrendWindow | null {
    const today: EvolutionPoint | undefined = evolution.points.at(-1);
    if (evolution.status !== 'ready' || today?.kind !== 'today') {
        return null;
    }
    const oldest: EvolutionPoint | undefined = evolution.points.find(
        (point: EvolutionPoint): boolean =>
            point.kind === 'month' && point.totalMinor > 0 && monthsBetween(point, today) <= TREND_WINDOW_MONTHS
    );
    if (oldest === undefined || monthsBetween(oldest, today) < 1) {
        return null;
    }
    return {
        fromShares: sharesOf(oldest),
        toShares: sharesOf(today),
        months: monthsBetween(oldest, today),
        estimated: oldest.quality.estimatedShareBps > 0
    };
}

function directionOf(fromBps: number, toBps: number): TrendDirection {
    if (Math.abs(toBps - fromBps) < STABLE_BELOW_BPS) {
        return 'stable';
    }
    return toBps < fromBps ? 'fell' : 'rose';
}

function trendOf(span: TrendWindow, item: ContributionClass): ShareTrend | null {
    const fromBps: number | undefined = span.fromShares.get(item.classId);
    const toBps: number | undefined = span.toShares.get(item.classId);
    if (fromBps === undefined || toBps === undefined) {
        return null;
    }
    return {
        direction: directionOf(fromBps, toBps),
        fromBps,
        toBps,
        targetBps: item.targetBps,
        months: span.months,
        estimated: span.estimated,
        aboveTarget: toBps > item.targetBps
    };
}

export function shareTrends(
    evolution: ContributionEvolution | undefined,
    classes: readonly ContributionClass[]
): ReadonlyMap<string, ShareTrend> {
    const trends: Map<string, ShareTrend> = new Map<string, ShareTrend>();
    const span: TrendWindow | null = evolution === undefined ? null : trendWindow(evolution);
    if (span === null) {
        return trends;
    }
    classes.forEach((item: ContributionClass): void => {
        const trend: ShareTrend | null = trendOf(span, item);
        if (trend !== null) {
            trends.set(item.classId, trend);
        }
    });
    return trends;
}
