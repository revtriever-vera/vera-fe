import { describe, expect, it } from 'vitest';
import type { TFunction } from 'i18next';
import type { z } from 'zod';
import { i18n } from '@/shared/lib/i18n';
import { createFixedIncomeSchema, type FixedIncomeFormInput } from '../schemas/fixed-income.schema';
import { missingFields, submitHint } from './fixed-income-hint';

const TODAY: string = '2026-11-30';

function input(overrides: Partial<FixedIncomeFormInput> = {}): FixedIncomeFormInput {
    return {
        kind: 'cdb',
        issuer: { id: 'i', name: 'Banco XP', groupId: 'g', groupName: 'XP', kind: 'bank', fgcAssociated: true },
        name: 'CDB Banco XP',
        indexer: 'cdi_percent',
        rate: '110',
        applied: 5000000,
        currency: 'BRL',
        appliedAt: '2025-03-10',
        maturityDate: '2028-03-10',
        classId: 'class-rf',
        holder: 'all',
        liquidity: null,
        ...overrides
    };
}

describe('fixed-income-hint', () => {
    const t: TFunction<'portfolioAssets'> = i18n.getFixedT('pt-BR', 'portfolioAssets');
    const schema: z.ZodType<FixedIncomeFormInput> = createFixedIncomeSchema(t, TODAY, true);

    it('título completo não tem o que faltar nem aviso', () => {
        expect(missingFields(schema, input())).toEqual([]);
        expect(submitHint([], t, 'pt-BR')).toBeNull();
    });

    it('lista os campos na ordem do formulário, sem repetir', () => {
        const fields: readonly string[] = missingFields(schema, input({ issuer: null, maturityDate: null, applied: null, rate: '' }));

        expect(fields).toEqual(['issuer', 'rate', 'applied', 'maturityDate']);
    });

    it('monta uma frase só com a lista do idioma', () => {
        expect(submitHint(['issuer', 'rate', 'maturityDate'], t, 'pt-BR')).toBe(
            'Para adicionar, preencha o emissor, a taxa e o vencimento.'
        );
        expect(submitHint(['issuer'], i18n.getFixedT('en', 'portfolioAssets'), 'en')).toBe('To add it, fill in the issuer.');
    });
});
