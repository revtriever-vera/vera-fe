import { INCOME_REVIEW_REASONS, INCOME_SOURCES, type IncomeGroup, type IncomePayer, type TaxReportIncome } from '../types';

const REVIEW_RANK_OFFSET: number = 1000;

function groupKey(group: IncomeGroup): string {
    return `${group.sheet}:${group.code ?? ''}:${group.reason ?? ''}`;
}

function groupRank(group: IncomeGroup): number {
    if (group.reason === null) {
        return Number(group.code ?? REVIEW_RANK_OFFSET);
    }
    return REVIEW_RANK_OFFSET + INCOME_REVIEW_REASONS.indexOf(group.reason);
}

function mergePayers(payers: readonly IncomePayer[]): IncomePayer[] {
    const byAsset: Map<string, IncomePayer> = new Map<string, IncomePayer>();
    for (const payer of payers) {
        const seen: IncomePayer | undefined = byAsset.get(payer.assetId);
        byAsset.set(
            payer.assetId,
            seen === undefined
                ? payer
                : {
                      ...seen,
                      amountMinor: seen.amountMinor + payer.amountMinor,
                      withholdingLikely: seen.withholdingLikely || payer.withholdingLikely
                  }
        );
    }
    return [...byAsset.values()].sort((a: IncomePayer, b: IncomePayer): number => a.symbol.localeCompare(b.symbol));
}

function mergeGroups(groups: readonly IncomeGroup[]): IncomeGroup[] {
    const byKey: Map<string, IncomeGroup> = new Map<string, IncomeGroup>();
    for (const group of groups) {
        const seen: IncomeGroup | undefined = byKey.get(groupKey(group));
        byKey.set(groupKey(group), seen === undefined ? group : { ...seen, payers: [...seen.payers, ...group.payers] });
    }
    return [...byKey.values()]
        .map((group: IncomeGroup): IncomeGroup => ({ ...group, payers: mergePayers(group.payers) }))
        .sort((a: IncomeGroup, b: IncomeGroup): number => groupRank(a) - groupRank(b));
}

export function mergeIncome(incomes: readonly (TaxReportIncome | undefined)[]): TaxReportIncome | undefined {
    const known: readonly TaxReportIncome[] = incomes.filter(
        (income: TaxReportIncome | undefined): income is TaxReportIncome => income !== undefined
    );
    if (known.length === 0) {
        return undefined;
    }
    const groups: IncomeGroup[] = mergeGroups(known.flatMap((income: TaxReportIncome): IncomeGroup[] => income.groups));
    return { source: groups.length === 0 ? INCOME_SOURCES.none : INCOME_SOURCES.statement, groups };
}
