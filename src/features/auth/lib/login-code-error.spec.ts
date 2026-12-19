import { describe, expect, it } from 'vitest';
import type { TFunction } from 'i18next';
import { ApiError } from '@/shared/lib/api/api-error';
import { i18n } from '@/shared/lib/i18n';
import { cooldownSeconds, isLoginCodeError, loginCodeErrorMessage, loginErrorCode } from './login-code-error';

const t: TFunction<'auth'> = i18n.getFixedT('pt-BR', 'auth');
const en: TFunction<'auth'> = i18n.getFixedT('en', 'auth');

function apiError(type: string, status: number, meta?: Record<string, unknown>): ApiError {
    return new ApiError({ type, title: type, status, detail: 'detalhe', requestId: 'req-1', meta });
}

describe('loginCodeErrorMessage', () => {
    it.each([
        ['identity.login_code_invalid', 400, 'Código incorreto. Confira os números no e-mail e tente de novo.'],
        ['identity.login_code_spent', 400, 'Este código não vale mais. Peça um código novo.'],
        ['identity.login_code_cooldown', 429, 'Já enviamos um código há pouco. Use o que chegou ou peça outro quando a contagem terminar.'],
        ['core.too_many_attempts', 429, 'Muitas tentativas. Aguarde alguns minutos e tente de novo.'],
        [
            'identity.email_in_use',
            409,
            'Este e-mail já tem uma conta criada por outro jeito de entrar. Use Trocar e-mail para voltar e entrar como da primeira vez.'
        ],
        ['validation_failed', 400, 'Digite um e-mail válido, como nome@exemplo.com.']
    ])('maps %s', (type: string, status: number, message: string): void => {
        expect(loginCodeErrorMessage(t, apiError(type, status))).toBe(message);
    });

    it('has the English copy', (): void => {
        expect(loginCodeErrorMessage(en, apiError('identity.login_code_spent', 400))).toBe(
            'This code is no longer valid. Request a new one.'
        );
    });

    it('hands an unknown code to the fallback of the page', (): void => {
        const message: string = loginCodeErrorMessage(t, apiError('invites.invalid', 410), (): string => 'do convite');

        expect(message).toBe('do convite');
    });

    it('falls back to the generic message without a page fallback', (): void => {
        expect(loginCodeErrorMessage(t, apiError('identity.algo_novo', 400))).toBe(
            'Não foi possível entrar. Tente novamente em instantes.'
        );
        expect(loginCodeErrorMessage(t, new Error('network'))).toBe('Não foi possível entrar. Tente novamente em instantes.');
    });
});

describe('isLoginCodeError', () => {
    it('is true for the errors of the code itself and false for the rest', (): void => {
        expect(isLoginCodeError(apiError('identity.login_code_invalid', 400))).toBe(true);
        expect(isLoginCodeError(apiError('identity.login_code_spent', 400))).toBe(true);
        expect(isLoginCodeError(apiError('core.too_many_attempts', 429))).toBe(true);
        expect(isLoginCodeError(apiError('invites.email_mismatch', 409))).toBe(false);
        expect(isLoginCodeError(new Error('network'))).toBe(false);
    });
});

describe('loginErrorCode', () => {
    it('reads the type of an API error and says unknown otherwise', (): void => {
        expect(loginErrorCode(apiError('identity.login_code_spent', 400))).toBe('identity.login_code_spent');
        expect(loginErrorCode(new Error('network'))).toBe('unknown');
    });
});

describe('cooldownSeconds', () => {
    it('reads the seconds left of a cooldown', (): void => {
        expect(cooldownSeconds(apiError('identity.login_code_cooldown', 429, { retryAfterSeconds: 41.2 }))).toBe(42);
    });

    it('waits the whole minute when the API sends no seconds', (): void => {
        expect(cooldownSeconds(apiError('identity.login_code_cooldown', 429))).toBe(60);
        expect(cooldownSeconds(apiError('identity.login_code_cooldown', 429, { retryAfterSeconds: 'x' }))).toBe(60);
    });

    it('is null for any other error', (): void => {
        expect(cooldownSeconds(apiError('core.too_many_attempts', 429, { retryAfterSeconds: 30 }))).toBeNull();
        expect(cooldownSeconds(new Error('network'))).toBeNull();
    });
});
