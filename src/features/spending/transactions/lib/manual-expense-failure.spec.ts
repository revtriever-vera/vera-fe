import { describe, expect, it } from 'vitest';
import type { TFunction } from 'i18next';
import { ApiError } from '@/shared/lib/api/api-error';
import { i18n } from '@/shared/lib/i18n';
import { manualExpenseFailure } from './manual-expense-failure';

const t: TFunction<'spending'> = i18n.getFixedT('pt-BR', 'spending');

function problem(type: string, status: number, meta?: Record<string, unknown>): ApiError {
    return new ApiError({ type, title: 'x', status, detail: 'detail', requestId: null, ...(meta === undefined ? {} : { meta }) });
}

describe('manualExpenseFailure', () => {
    it.each([
        ['not_positive', 'amountMinor', 'Informe um valor maior que zero'],
        ['too_large', 'amountMinor', 'Use um valor de até R$ 1.000.000,00'],
        ['future', 'date', 'Escolha um dia dos últimos 90 dias, até hoje'],
        ['too_old', 'date', 'Escolha um dia dos últimos 90 dias, até hoje']
    ])('o motivo %s vai para o campo %s', (reason: string, field: string, message: string) => {
        expect(manualExpenseFailure(t, problem('transactions.invalid_manual_expense', 422, { reason }), 'R$ 1.000.000,00')).toEqual({
            field,
            message
        });
    });

    it('motivo sem campo próprio vira uma mensagem geral', () => {
        expect(manualExpenseFailure(t, problem('transactions.invalid_manual_expense', 422, { reason: 'malformed' }), '')).toEqual({
            field: null,
            message: 'Confira o valor, o que foi e o dia do gasto.'
        });
    });

    it('categoria que não serve vai para o campo da categoria', () => {
        expect(manualExpenseFailure(t, problem('transactions.category_kind_mismatch', 422), '')).toEqual({
            field: 'categoryId',
            message: 'Essa categoria não vale para esse tipo de transação.'
        });
    });

    it('módulo desligado e papel de leitura viram mensagem geral', () => {
        expect(manualExpenseFailure(t, problem('transactions.spending_off', 409), '').message).toBe(
            'Gastos está desligado nesta conta. Ligue em Configurações para lançar gastos.'
        );
        expect(manualExpenseFailure(t, problem('members.forbidden_role', 403), '').message).toBe(
            'Seu acesso a esta conta é só de leitura.'
        );
    });

    it('erro de rede cai no genérico', () => {
        expect(manualExpenseFailure(t, new TypeError('Failed to fetch'), '')).toEqual({
            field: null,
            message: 'Não foi possível concluir. Tente de novo em instantes.'
        });
    });
});
