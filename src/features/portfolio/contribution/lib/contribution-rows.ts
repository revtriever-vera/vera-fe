import { toClassColorKey } from '../../lib/class-color';
import type { ClassColorKey, Overview, OverviewClass } from '../../types';
import type { ContributionClass, ContributionSuggestion } from '../types';

export interface ContributionRow {
    readonly classId: string;
    readonly systemKey: string | null;
    readonly name: string | null;
    readonly colorKey: ClassColorKey;
    readonly shareBps: number;
    readonly targetBps: number;
    readonly deviationBps: number;
    readonly suggestedMinor: number | null;
}

function suggestedByClass(suggestion: ContributionSuggestion | undefined): ReadonlyMap<string, number> | null {
    if (suggestion === undefined) {
        return null;
    }
    return new Map(suggestion.classes.map((item: ContributionClass): [string, number] => [item.classId, item.amountMinor]));
}

function toRow(item: OverviewClass, suggested: ReadonlyMap<string, number> | null): ContributionRow {
    return {
        classId: item.classId,
        systemKey: item.systemKey,
        name: item.name,
        colorKey: toClassColorKey(item.colorKey),
        shareBps: item.shareBps,
        targetBps: item.targetBps,
        deviationBps: item.deviationBps,
        suggestedMinor: suggested === null ? null : (suggested.get(item.classId) ?? 0)
    };
}

export function contributionRows(overview: Overview, suggestion: ContributionSuggestion | undefined): readonly ContributionRow[] {
    const suggested: ReadonlyMap<string, number> | null = suggestedByClass(suggestion);
    return overview.classes
        .filter((item: OverviewClass): boolean => item.targetBps > 0 || item.shareBps > 0)
        .map((item: OverviewClass): ContributionRow => toRow(item, suggested))
        .sort((a: ContributionRow, b: ContributionRow): number => a.deviationBps - b.deviationBps);
}

export function isAboveTarget(row: ContributionRow): boolean {
    return row.deviationBps > 0;
}
