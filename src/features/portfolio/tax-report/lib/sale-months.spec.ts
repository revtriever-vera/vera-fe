import { describe, expect, it } from 'vitest';
import { saleMonth } from '../../../../../test/fixtures/tax-report';
import type { SaleMonth } from '../types';
import { mergeSaleMonths, needsReview, saleNotes } from './sale-months';

describe('saleNotes', () => {
    it('mês sem review não tem aviso', () => {
        expect(saleNotes(saleMonth({ stocksSoldMinor: 225000, review: false }))).toEqual([]);
    });

    it('ações acima de R$ 20 mil, FII, ETF ou BDR e venda sem valor', () => {
        expect(saleNotes(saleMonth())).toEqual(['stocks']);
        expect(saleNotes(saleMonth({ stocksSoldMinor: 2000000, otherSoldMinor: 105000 }))).toEqual(['others']);
        expect(saleNotes(saleMonth({ stocksSoldMinor: 100, unknownAmount: true }))).toEqual(['unknown']);
        expect(saleNotes(saleMonth({ otherSoldMinor: 100, unknownAmount: true }))).toEqual(['unknown', 'stocks', 'others']);
    });
});

describe('mergeSaleMonths', () => {
    it('sem nenhuma lista, não há seção', () => {
        expect(mergeSaleMonths([undefined])).toBeUndefined();
    });

    it('soma o mesmo mês e marca quando a soma passa de R$ 20 mil', () => {
        const merged: readonly SaleMonth[] | undefined = mergeSaleMonths([
            [saleMonth({ month: '2025-05', stocksSoldMinor: 1500000, review: false })],
            undefined,
            [
                saleMonth({ month: '2025-05', stocksSoldMinor: 600000, review: false, unknownAmount: false }),
                saleMonth({ month: '2025-02', stocksSoldMinor: 100, review: false })
            ]
        ]);

        expect(merged).toEqual([
            saleMonth({ month: '2025-02', stocksSoldMinor: 100, review: false }),
            saleMonth({ month: '2025-05', stocksSoldMinor: 2100000, review: true })
        ]);
        expect(needsReview(merged ?? [])).toBe(true);
    });

    it('sem nenhum mês marcado, não pede o ReVar', () => {
        expect(needsReview([saleMonth({ review: false })])).toBe(false);
    });
});
