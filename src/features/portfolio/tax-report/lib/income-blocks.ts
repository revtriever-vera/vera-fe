import { INCOME_SHEETS, type IncomeGroup, type IncomePayer, type IncomeReviewReason, type IncomeSheet } from '../types';

export interface IncomeReviewNote {
    readonly reason: IncomeReviewReason | null;
    readonly label: string;
}

export interface IncomeRow {
    readonly key: string;
    readonly payer: IncomePayer;
    readonly note: IncomeReviewNote | null;
}

export interface IncomeBlock {
    readonly key: string;
    readonly sheet: IncomeSheet;
    readonly code: string | null;
    readonly label: string;
    readonly rows: readonly IncomeRow[];
}

const REVIEW_KEY: string = 'review';

function codedBlock(group: IncomeGroup): IncomeBlock {
    return {
        key: `${group.sheet}:${group.code ?? ''}`,
        sheet: group.sheet,
        code: group.code,
        label: group.label,
        rows: group.payers.map((payer: IncomePayer): IncomeRow => ({ key: payer.assetId, payer, note: null }))
    };
}

function reviewRows(group: IncomeGroup): readonly IncomeRow[] {
    return group.payers.map((payer: IncomePayer): IncomeRow => ({
        key: `${group.reason ?? ''}:${payer.assetId}`,
        payer,
        note: { reason: group.reason, label: group.label }
    }));
}

export function incomeBlocks(groups: readonly IncomeGroup[]): readonly IncomeBlock[] {
    const coded: readonly IncomeBlock[] = groups
        .filter((group: IncomeGroup): boolean => group.sheet !== INCOME_SHEETS.review)
        .map(codedBlock);
    const review: readonly IncomeRow[] = groups
        .filter((group: IncomeGroup): boolean => group.sheet === INCOME_SHEETS.review)
        .flatMap(reviewRows);
    if (review.length === 0) {
        return coded;
    }
    return [...coded, { key: REVIEW_KEY, sheet: INCOME_SHEETS.review, code: null, label: '', rows: review }];
}
