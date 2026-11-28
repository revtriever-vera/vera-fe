import type { CutsResponse } from '../../types';

export type CutsStatusTextKey =
    'status.cutSuggested' | 'status.exceedsFlexible' | 'status.goalMet' | 'status.noIncome' | 'status.noIncomeWithGoal';

export type CutsStatusLabelKey = 'status.gapLabel' | 'status.metLabel';

export interface CutsStatusView {
    readonly labelKey: CutsStatusLabelKey | null;
    readonly textKey: CutsStatusTextKey;
    readonly amountMinor: number | null;
    readonly tone: 'caution' | 'positive' | null;
    readonly count: number;
    readonly goalBps: number | null;
}

function noIncomeView(goalBps: number): CutsStatusView {
    if (goalBps <= 0) {
        return { labelKey: null, textKey: 'status.noIncome', amountMinor: null, tone: null, count: 0, goalBps: null };
    }
    return { labelKey: null, textKey: 'status.noIncomeWithGoal', amountMinor: null, tone: null, count: 0, goalBps };
}

export function cutsStatusView(cuts: CutsResponse): CutsStatusView | null {
    switch (cuts.status) {
        case 'no_data':
            return null;
        case 'no_income':
            return noIncomeView(cuts.goal.bps);
        case 'goal_met':
            return {
                labelKey: 'status.metLabel',
                textKey: 'status.goalMet',
                amountMinor: cuts.surplusMinor,
                tone: 'positive',
                count: 0,
                goalBps: null
            };
        case 'exceeds_flexible':
            return {
                labelKey: 'status.gapLabel',
                textKey: 'status.exceedsFlexible',
                amountMinor: cuts.gapMinor,
                tone: 'caution',
                count: 0,
                goalBps: null
            };
        case 'cut_suggested':
            return {
                labelKey: 'status.gapLabel',
                textKey: 'status.cutSuggested',
                amountMinor: cuts.gapMinor,
                tone: 'caution',
                count: cuts.categoriesWithCut,
                goalBps: null
            };
    }
}
