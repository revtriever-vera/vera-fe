import { describe, expect, it } from 'vitest';
import type { TFunction } from 'i18next';
import type { z } from 'zod';
import { i18n } from '@/shared/lib/i18n';
import { createStartConnectionSchema, type StartConnectionInput } from './start-connection.schema';

const t: TFunction<'spendingConnections'> = i18n.getFixedT('pt-BR', 'spendingConnections');

describe('createStartConnectionSchema', () => {
    it('aceita CPF válido formatado ou só dígitos', () => {
        const schema: z.ZodType<StartConnectionInput> = createStartConnectionSchema(t);

        expect(schema.safeParse({ cpf: '529.982.247-25' }).success).toBe(true);
        expect(schema.safeParse({ cpf: '52998224725' }).success).toBe(true);
    });

    it('pede o CPF quando está vazio', () => {
        const result: z.SafeParseReturnType<StartConnectionInput, StartConnectionInput> = createStartConnectionSchema(t).safeParse({
            cpf: '   '
        });

        expect(result.success).toBe(false);
        if (!result.success) {
            expect(result.error.issues[0]?.message).toBe('Informe seu CPF.');
        }
    });

    it('recusa CPF com dígito verificador inválido', () => {
        const result: z.SafeParseReturnType<StartConnectionInput, StartConnectionInput> = createStartConnectionSchema(t).safeParse({
            cpf: '111.111.111-11'
        });

        expect(result.success).toBe(false);
        if (!result.success) {
            expect(result.error.issues[0]?.message).toBe('Esse CPF não é válido. Confira os 11 dígitos.');
        }
    });
});
