import { describe, expect, it } from 'vitest';
import type { TFunction } from 'i18next';
import type { z } from 'zod';
import { i18n } from '@/shared/lib/i18n';
import { createCredentialsSchema, type CredentialsFormInput } from './credentials.schema';

const ptBR: TFunction<'spendingConnections'> = i18n.getFixedT('pt-BR', 'spendingConnections');
const en: TFunction<'spendingConnections'> = i18n.getFixedT('en', 'spendingConnections');
const VALID: CredentialsFormInput = { clientId: '3f9a1c2e-5b7d-4e8f-9a0b-1c2d3e4f5a6b', clientSecret: 'segredo-qualquer' };

function messages(input: CredentialsFormInput, t: TFunction<'spendingConnections'> = ptBR): Record<string, string> {
    const result: z.SafeParseReturnType<CredentialsFormInput, CredentialsFormInput> = createCredentialsSchema(t).safeParse(input);
    if (result.success) {
        return {};
    }
    return Object.fromEntries(result.error.issues.map((issue): [string, string] => [String(issue.path[0]), issue.message]));
}

describe('createCredentialsSchema', () => {
    it('aceita o formulário completo', () => {
        expect(messages(VALID)).toEqual({});
    });

    it('recusa Client ID que não é uuid, com a mensagem traduzida', () => {
        expect(messages({ ...VALID, clientId: 'abc' })['clientId']).toBe('O Client ID é um código no formato 3f9a1c2e-…');
        expect(messages({ ...VALID, clientId: 'abc' }, en)['clientId']).toBe('The Client ID is a code like 3f9a1c2e-…');
    });

    it('aceita o Client ID em maiúsculas e com espaços nas pontas', () => {
        expect(messages({ ...VALID, clientId: ` ${VALID.clientId.toUpperCase()} ` })).toEqual({});
    });

    it('recusa Client Secret vazio', () => {
        expect(messages({ ...VALID, clientSecret: '' })['clientSecret']).toBe('Informe o Client Secret.');
    });

    it.each(['short', 'secret with spaces', 'x'.repeat(257)])('recusa segredo fora do contrato', (clientSecret: string) => {
        expect(messages({ ...VALID, clientSecret })['clientSecret']).toContain('16 a 256');
    });
});
