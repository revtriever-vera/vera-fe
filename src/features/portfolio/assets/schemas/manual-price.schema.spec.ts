import type { TFunction } from 'i18next';
import { describe, expect, it } from 'vitest';
import { i18n } from '@/shared/lib/i18n';
import type { SafeParseReturnType, ZodIssue } from 'zod';
import { createManualPriceSchema, type ManualPriceFormInput } from './manual-price.schema';

const t: TFunction<'portfolioAssets'> = i18n.getFixedT('pt-BR', 'portfolioAssets');

function messages(input: unknown): readonly string[] {
    const result: SafeParseReturnType<unknown, ManualPriceFormInput> = createManualPriceSchema(t).safeParse(input);
    return result.success ? [] : result.error.issues.map((issue: ZodIssue): string => issue.message);
}

describe('createManualPriceSchema', () => {
    it('aceita preço, moeda e data', () => {
        expect(messages({ price: '230,10', currency: 'USD', priceDate: '2026-11-28' })).toEqual([]);
    });

    it('explica o que falta', () => {
        expect(messages({ price: '', currency: 'USD', priceDate: null })).toEqual(['Informe o preço.', 'Escolha a data do preço.']);
        expect(messages({ price: 'abc', currency: 'BRL', priceDate: '2026-11-28' })).toEqual([
            'Use um número maior que zero, como 230,10.'
        ]);
    });
});
