import { isEstimated } from './evolution-series';
import { POINT_KIND, type ClassContribution, type EvolutionPoint, type EvolutionRankingRow } from '../types';

export interface RankingGroups {
    readonly top: readonly EvolutionRankingRow[];
    readonly bottom: readonly EvolutionRankingRow[];
    readonly topGrew: boolean;
}

function isActive(row: EvolutionRankingRow): boolean {
    return row.startMinor !== 0 || row.endMinor !== 0 || row.contributionMinor !== 0;
}

export function rankingGroups(ranking: readonly EvolutionRankingRow[]): RankingGroups {
    const active: readonly EvolutionRankingRow[] = ranking.filter(isActive);
    const half: number = Math.ceil(active.length / 2);
    const top: readonly EvolutionRankingRow[] = active.slice(0, half);
    return { top, bottom: active.slice(half).reverse(), topGrew: top.every((row: EvolutionRankingRow): boolean => row.variationMinor > 0) };
}

export interface HistoryQuality {
    readonly estimatedMonths: number;
    readonly hasMissing: boolean;
}

export function historyQuality(points: readonly EvolutionPoint[]): HistoryQuality {
    const months: readonly EvolutionPoint[] = points.filter((point: EvolutionPoint): boolean => point.kind === POINT_KIND.month);
    return {
        estimatedMonths: months.filter(isEstimated).length,
        hasMissing: points.some((point: EvolutionPoint): boolean => point.quality.missingCount > 0)
    };
}

export function windowEstimated(points: readonly EvolutionPoint[]): boolean {
    return points.some(isEstimated);
}

export function edgesEstimated(points: readonly EvolutionPoint[]): boolean {
    const first: EvolutionPoint | undefined = points[0];
    const last: EvolutionPoint | undefined = points.at(-1);
    return (first !== undefined && isEstimated(first)) || (last !== undefined && isEstimated(last));
}

export function contributionRows(rows: readonly ClassContribution[]): readonly ClassContribution[] {
    return rows
        .filter((row: ClassContribution): boolean => row.contributionMinor !== 0)
        .sort((left: ClassContribution, right: ClassContribution): number => right.contributionMinor - left.contributionMinor);
}

export function clampIndex(selected: number | null, count: number): number {
    if (selected === null || selected >= count) {
        return Math.max(0, count - 1);
    }
    return Math.max(0, selected);
}
