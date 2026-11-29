import type { TFunction } from 'i18next';
import type { z, ZodIssue } from 'zod';
import { describe, expect, it } from 'vitest';
import { i18n } from '@/shared/lib/i18n';
import { createOwnAssetSchema, type OwnAssetFormInput } from './own-asset.schema';

const t: TFunction<'portfolioAssets'> = i18n.getFixedT('pt-BR', 'portfolioAssets');
const schema: z.ZodType<OwnAssetFormInput> = createOwnAssetSchema(t);

function messages(input: OwnAssetFormInput): string[] {
    const result: z.SafeParseReturnType<OwnAssetFormInput, OwnAssetFormInput> = schema.safeParse(input);
    return result.error?.issues.map((issue: ZodIssue): string => issue.message) ?? [];
}

describe('createOwnAssetSchema', () => {
    it('normaliza o ticker para maiúsculas e apara o nome', () => {
        expect(schema.parse({ symbol: ' brk.b ', name: ' Berkshire ', kind: 'stock' })).toEqual({
            symbol: 'BRK.B',
            name: 'Berkshire',
            kind: 'stock'
        });
    });

    it('exige o ticker e o nome', () => {
        expect(messages({ symbol: '', name: '', kind: 'crypto' })).toEqual(['Informe o ticker.', 'Informe o nome do ativo.']);
    });

    it('recusa ticker fora do formato e nome longo demais', () => {
        expect(messages({ symbol: 'TESTE CORP', name: 'x'.repeat(121), kind: 'stock' })).toEqual([
            'Use até 12 letras, números, ponto ou hífen, como BRK.B.',
            'Use até 120 caracteres.'
        ]);
    });
});
