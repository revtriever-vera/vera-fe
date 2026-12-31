import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import { i18n } from '@/shared/lib/i18n';
import { createManualExpenseSchema, type ManualExpenseFormInput } from './manual-expense.schema';

const schema: z.ZodType<ManualExpenseFormInput> = createManualExpenseSchema(i18n.getFixedT('pt-BR', 'spending'), {
    window: { min: '2026-09-15', max: '2026-12-14' },
    maxLabel: 'R$ 1.000.000,00'
});

const VALID: ManualExpenseFormInput = { amountMinor: 3000, description: '  Mercado ', date: '2026-12-14', categoryId: null };

function firstIssue(input: Partial<ManualExpenseFormInput>): { path: unknown; message: string | undefined } {
    const result: z.SafeParseReturnType<ManualExpenseFormInput, ManualExpenseFormInput> = schema.safeParse({ ...VALID, ...input });
    return { path: result.error?.issues[0]?.path, message: result.error?.issues[0]?.message };
}

describe('createManualExpenseSchema', () => {
    it('aceita valor, descrição e dia na janela, e apara a descrição', () => {
        const result: z.SafeParseReturnType<ManualExpenseFormInput, ManualExpenseFormInput> = schema.safeParse(VALID);

        expect(result.success).toBe(true);
        expect(result.data?.description).toBe('Mercado');
    });

    it.each([null, 0])('recusa o valor %s', (amountMinor: number | null) => {
        expect(firstIssue({ amountMinor })).toEqual({ path: ['amountMinor'], message: 'Informe um valor maior que zero' });
    });

    it('recusa valor acima do teto da API', () => {
        expect(firstIssue({ amountMinor: 100_000_001 })).toEqual({ path: ['amountMinor'], message: 'Use um valor de até R$ 1.000.000,00' });
    });

    it('recusa descrição vazia ou longa demais', () => {
        expect(firstIssue({ description: '   ' })).toEqual({ path: ['description'], message: 'Informe o que foi o gasto' });
        expect(firstIssue({ description: 'x'.repeat(61) })).toEqual({ path: ['description'], message: 'Use até 60 caracteres' });
    });

    it.each([null, '2026-12-15', '2026-09-14'])('recusa o dia %s, fora da janela', (date: string | null) => {
        expect(firstIssue({ date })).toEqual({ path: ['date'], message: 'Escolha um dia dos últimos 90 dias, até hoje' });
    });
});
