import { describe, expect, it } from 'vitest';
import type { TFunction } from 'i18next';
import { i18n } from '@/shared/lib/i18n';
import { createLoginCodeSchema, createLoginEmailSchema, onlyCodeDigits } from './email-login.schema';

const t: TFunction<'auth'> = i18n.getFixedT('pt-BR', 'auth');

describe('createLoginEmailSchema', () => {
    it('trims a valid e-mail', (): void => {
        expect(createLoginEmailSchema(t).parse({ email: '  maria@exemplo.com ' })).toEqual({ email: 'maria@exemplo.com' });
    });

    it.each([
        ['', 'Digite o seu e-mail.'],
        ['maria@', 'Digite um e-mail válido, como nome@exemplo.com.']
    ])('rejects %j', (email: string, message: string): void => {
        const result: ReturnType<ReturnType<typeof createLoginEmailSchema>['safeParse']> = createLoginEmailSchema(t).safeParse({ email });

        expect(result.success).toBe(false);
        expect(result.error?.issues[0]?.message).toBe(message);
    });
});

describe('createLoginCodeSchema', () => {
    it('accepts 6 digits', (): void => {
        expect(createLoginCodeSchema(t).parse({ code: '012345' })).toEqual({ code: '012345' });
    });

    it.each(['12345', '1234567', 'abcdef'])('rejects %j', (code: string): void => {
        const result: ReturnType<ReturnType<typeof createLoginCodeSchema>['safeParse']> = createLoginCodeSchema(t).safeParse({ code });

        expect(result.error?.issues[0]?.message).toBe('Digite os 6 números do código.');
    });
});

describe('onlyCodeDigits', () => {
    it('keeps the first 6 digits of what was typed or pasted', (): void => {
        expect(onlyCodeDigits('123 456')).toBe('123456');
        expect(onlyCodeDigits('12-34-56-78')).toBe('123456');
        expect(onlyCodeDigits('abc')).toBe('');
    });
});
