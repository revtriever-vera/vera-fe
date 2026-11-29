import { describe, expect, it } from 'vitest';
import type { TFunction } from 'i18next';
import { i18n } from '@/shared/lib/i18n';
import { createEndSchema, createItemSchema, isInstallmentsLeft } from './net-worth-item.schema';

const t: TFunction<'netWorth'> = i18n.getFixedT('pt-BR', 'netWorth');
const TODAY: string = '2026-11-28';

function issues(result: { success: boolean; error?: { issues: { message: string }[] } }): readonly string[] {
    return result.error?.issues.map((issue: { message: string }): string => issue.message) ?? [];
}

describe('createItemSchema', () => {
    it('aceita só o tipo e o valor, com a data de hoje', () => {
        expect(
            createItemSchema(t, TODAY).safeParse({
                kind: 'fgts',
                valueMinor: 1,
                valueDate: TODAY,
                name: '',
                holder: 'all',
                installmentMinor: null,
                installmentsLeft: ''
            }).success
        ).toBe(true);
    });

    it('pede valor maior que zero, data até hoje e nome curto', () => {
        const result: ReturnType<ReturnType<typeof createItemSchema>['safeParse']> = createItemSchema(t, TODAY).safeParse({
            kind: 'fgts',
            valueMinor: 0,
            valueDate: '2026-11-29',
            name: 'x'.repeat(61),
            holder: 'all',
            installmentMinor: 0,
            installmentsLeft: '0'
        });
        expect(issues(result)).toEqual([
            'Informe um valor maior que zero.',
            'Use a data de hoje ou uma anterior.',
            'Use até 60 caracteres.',
            'Informe um valor maior que zero ou deixe em branco.',
            'Use um número de 1 a 1200.'
        ]);
    });
});

describe('isInstallmentsLeft', () => {
    it('aceita vazio ou um número inteiro de 1 a 1200', () => {
        expect(['', ' ', '1', '97', '1200'].map(isInstallmentsLeft)).toEqual([true, true, true, true, true]);
        expect(['0', '1201', '1.5', '-3', 'dez'].map(isInstallmentsLeft)).toEqual([false, false, false, false, false]);
    });
});

describe('createEndSchema', () => {
    it('pede a data', () => {
        expect(issues(createEndSchema(t, TODAY).safeParse({ endedOn: null }))).toEqual(['Informe a data.']);
    });
});
