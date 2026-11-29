import { describe, expect, it } from 'vitest';
import type { TFunction } from 'i18next';
import { i18n } from '@/shared/lib/i18n';
import { createEndSchema, createItemSchema } from './net-worth-item.schema';

const t: TFunction<'netWorth'> = i18n.getFixedT('pt-BR', 'netWorth');
const TODAY: string = '2026-11-28';

function issues(result: { success: boolean; error?: { issues: { message: string }[] } }): readonly string[] {
    return result.error?.issues.map((issue: { message: string }): string => issue.message) ?? [];
}

describe('createItemSchema', () => {
    it('aceita só o tipo e o valor, com a data de hoje', () => {
        expect(
            createItemSchema(t, TODAY).safeParse({ kind: 'fgts', valueMinor: 1, valueDate: TODAY, name: '', holder: 'all' }).success
        ).toBe(true);
    });

    it('pede valor maior que zero, data até hoje e nome curto', () => {
        const result: ReturnType<ReturnType<typeof createItemSchema>['safeParse']> = createItemSchema(t, TODAY).safeParse({
            kind: 'fgts',
            valueMinor: 0,
            valueDate: '2026-11-29',
            name: 'x'.repeat(61),
            holder: 'all'
        });
        expect(issues(result)).toEqual([
            'Informe um valor maior que zero.',
            'Use a data de hoje ou uma anterior.',
            'Use até 60 caracteres.'
        ]);
    });
});

describe('createEndSchema', () => {
    it('pede a data', () => {
        expect(issues(createEndSchema(t, TODAY).safeParse({ endedOn: null }))).toEqual(['Informe a data.']);
    });
});
