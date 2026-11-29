import { describe, expect, it } from 'vitest';
import type { TFunction } from 'i18next';
import { i18n } from '@/shared/lib/i18n';
import { accountView } from '../../../../../test/fixtures/spending';
import type { z } from 'zod';
import { createSaveTargetSchema, defaultSaveTarget, toConfirmBody, type SaveTargetValues } from './save-target.schema';

const t: TFunction<'spendingInbox'> = i18n.getFixedT('pt-BR', 'spendingInbox');

describe('save target', () => {
    it('começa na conta sugerida quando ela existe, ou numa conta nova com o nome do banco', () => {
        expect(defaultSaveTarget([accountView({ id: 'acc-1' })], 'acc-1', 'Banco Exemplo')).toEqual({
            mode: 'existing',
            accountId: 'acc-1',
            newAccountName: 'Banco Exemplo'
        });
        expect(defaultSaveTarget([accountView()], 'outra', null).accountId).toBe('');
        expect(defaultSaveTarget([], null, 'Banco Exemplo').mode).toBe('new');
    });

    it('pede a conta ou o nome, e limita o nome a 80 caracteres', () => {
        const schema: z.ZodType<SaveTargetValues> = createSaveTargetSchema(t);

        expect(schema.safeParse({ mode: 'existing', accountId: '', newAccountName: '' }).error?.issues[0]?.message).toBe(
            'Escolha a conta.'
        );
        expect(schema.safeParse({ mode: 'new', accountId: '', newAccountName: '' }).error?.issues[0]?.message).toBe(
            'Dê um nome para a conta nova.'
        );
        expect(schema.safeParse({ mode: 'new', accountId: '', newAccountName: 'x'.repeat(81) }).success).toBe(false);
    });

    it('manda só um entre a conta e o nome da conta nova', () => {
        expect(toConfirmBody({ mode: 'existing', accountId: 'acc-1', newAccountName: 'Banco' })).toEqual({ accountId: 'acc-1' });
        expect(toConfirmBody({ mode: 'new', accountId: 'acc-1', newAccountName: 'Banco' })).toEqual({ newAccountName: 'Banco' });
    });
});
