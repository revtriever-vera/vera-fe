import { describe, expect, it } from 'vitest';
import { bdrReviewGroup, dividendGroup, fiiIncomeGroup, incomePayer, jcpGroup, taxIncome } from '../../../../../test/fixtures/tax-report';
import type { IncomeGroup, TaxReportIncome } from '../types';
import { mergeIncome } from './merge-income';

function codes(income: TaxReportIncome | undefined): readonly (string | null)[] {
    return (income?.groups ?? []).map((group: IncomeGroup): string | null => group.code);
}

describe('mergeIncome', () => {
    it('sem nenhum titular com rendimentos, não há seção', () => {
        expect(mergeIncome([undefined, undefined])).toBeUndefined();
    });

    it('titular sem provento fica none', () => {
        expect(mergeIncome([taxIncome([])])).toEqual({ source: 'none', groups: [] });
    });

    it('junta as fichas na ordem da declaração', () => {
        const merged: TaxReportIncome | undefined = mergeIncome([
            taxIncome([bdrReviewGroup(), jcpGroup()]),
            undefined,
            taxIncome([fiiIncomeGroup(), dividendGroup()])
        ]);

        expect(merged?.source).toBe('statement');
        expect(codes(merged)).toEqual(['09', '10', '99', null]);
    });

    it('soma o mesmo pagador e mantém a marca de retenção', () => {
        const merged: TaxReportIncome | undefined = mergeIncome([
            taxIncome([dividendGroup([incomePayer({ amountMinor: 100 }), incomePayer({ assetId: 'b', symbol: 'BBAS3' })])]),
            taxIncome([dividendGroup([incomePayer({ amountMinor: 50, withholdingLikely: true })])])
        ]);

        expect(merged?.groups[0]?.payers).toEqual([
            incomePayer({ assetId: 'b', symbol: 'BBAS3' }),
            incomePayer({ amountMinor: 150, withholdingLikely: true })
        ]);
    });
});
