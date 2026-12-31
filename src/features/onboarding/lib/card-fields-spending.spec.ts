import { describe, expect, it } from 'vitest';
import { card } from '../../../../test/fixtures/onboarding-portfolio';
import { statementReviewCard } from '../../../../test/fixtures/onboarding-spending';
import { isStatementReview, readStatementReview, type StatementReviewFields } from './card-fields';

describe('card-fields de gastos', () => {
    it('separa a conferência do extrato da conferência de investimentos', () => {
        expect(isStatementReview(statementReviewCard())).toBe(true);
        expect(isStatementReview(card('review', { positions: [] }))).toBe(false);
    });

    it('lê os totais, o período e a amostra do extrato', () => {
        const fields: StatementReviewFields = readStatementReview(statementReviewCard());

        expect(fields).toMatchObject({
            transactions: 38,
            outflowMinor: 482_350,
            inflowMinor: 650_000,
            currency: 'BRL',
            periodStart: '2026-10-01',
            periodEnd: '2026-10-31',
            pagesNotRead: 1
        });
        expect(fields.sample).toHaveLength(2);
    });

    it('campo ausente ou estranho vira zero ou vazio', () => {
        const fields: StatementReviewFields = readStatementReview(
            card('review', { module: 'spending', transactions: 'muitas', sample: [{ description: 'sem data' }, 'lixo'] })
        );

        expect(fields).toEqual({
            transactions: 0,
            outflowMinor: 0,
            inflowMinor: 0,
            currency: '',
            periodStart: null,
            periodEnd: null,
            pagesNotRead: 0,
            sample: []
        });
    });
});
