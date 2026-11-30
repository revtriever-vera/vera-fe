import type { CutSuggestion, CutsResponse } from '../../types';

export const MIN_VISIBLE_CUT_MINOR: number = 100;
const BPS_BASE: number = 10000;
const PERCENT: number = 100;

export interface CutRows {
    readonly withCut: readonly CutSuggestion[];
    readonly rest: readonly CutSuggestion[];
    readonly scaleMinor: number;
}

export type CutTrend = 'rose' | 'same' | 'below' | 'noAverage';

export type CutReason = 'beyondAverage' | 'tinyCut' | 'noCut' | null;

export function hasVisibleCut(suggestion: CutSuggestion): boolean {
    return suggestion.cutMinor >= MIN_VISIBLE_CUT_MINOR;
}

export function splitCutRows(suggestions: readonly CutSuggestion[]): CutRows {
    const scaleMinor: number = suggestions.reduce((max: number, row: CutSuggestion): number => Math.max(max, row.spentMinor), 0);
    return {
        withCut: suggestions.filter(hasVisibleCut),
        rest: suggestions.filter((row: CutSuggestion): boolean => !hasVisibleCut(row)),
        scaleMinor
    };
}

export function cutTrend(suggestion: CutSuggestion): CutTrend {
    if (suggestion.averageMinor === null) {
        return 'noAverage';
    }
    if (suggestion.spentMinor > suggestion.averageMinor) {
        return 'rose';
    }
    return suggestion.spentMinor === suggestion.averageMinor ? 'same' : 'below';
}

export function riseBps(suggestion: CutSuggestion): number | null {
    if (suggestion.averageMinor === null || suggestion.averageMinor <= 0) {
        return null;
    }
    return Math.round(((suggestion.spentMinor - suggestion.averageMinor) * BPS_BASE) / suggestion.averageMinor);
}

export function cutReason(suggestion: CutSuggestion): CutReason {
    if (!hasVisibleCut(suggestion)) {
        return suggestion.excessMinor > 0 ? 'tinyCut' : 'noCut';
    }
    return suggestion.cutMinor > suggestion.excessMinor ? 'beyondAverage' : null;
}

export function belowAverageMinor(suggestion: CutSuggestion): number {
    return Math.max(0, (suggestion.averageMinor ?? 0) - suggestion.limitMinor);
}

export function cutsBeyondExcess(cuts: CutsResponse): boolean {
    return cuts.status === 'cut_suggested' && cuts.gapMinor > cuts.excessTotalMinor;
}

export function sharePercent(minor: number, scaleMinor: number): number {
    if (scaleMinor <= 0) {
        return 0;
    }
    return Math.min(PERCENT, Math.max(0, (minor / scaleMinor) * PERCENT));
}
