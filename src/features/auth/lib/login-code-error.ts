import type { TFunction } from 'i18next';
import type ptBRAuth from '@/shared/lib/i18n/resources/pt-BR/auth.json';
import { ApiError } from '@/shared/lib/api/api-error';
import { LOGIN_CODE_ERROR } from '../types';
import { authErrorMessage } from './auth-error-message';

type AuthDictionary = typeof ptBRAuth;

type AuthKey = { [K in keyof AuthDictionary]: AuthDictionary[K] extends string ? K : never }[keyof AuthDictionary];

export type LoginErrorMessage = (t: TFunction<'auth'>, error: Error) => string;

const DEFAULT_COOLDOWN_SECONDS: number = 60;

const CODE_KEYS: Readonly<Record<string, AuthKey>> = {
    [LOGIN_CODE_ERROR.invalid]: 'codeErrorInvalid',
    [LOGIN_CODE_ERROR.spent]: 'codeErrorSpent',
    [LOGIN_CODE_ERROR.cooldown]: 'codeErrorCooldown',
    'core.too_many_attempts': 'errorTooManyAttempts',
    'identity.email_in_use': 'codeErrorEmailInUse',
    validation_failed: 'emailInvalid'
};

const CODE_ERRORS: ReadonlySet<string> = new Set<string>([
    LOGIN_CODE_ERROR.invalid,
    LOGIN_CODE_ERROR.spent,
    LOGIN_CODE_ERROR.cooldown,
    'core.too_many_attempts'
]);

export function isLoginCodeError(error: Error): boolean {
    return CODE_ERRORS.has(loginErrorCode(error));
}

export function loginErrorCode(error: Error): string {
    return error instanceof ApiError ? error.problem.type : 'unknown';
}

export function loginCodeErrorMessage(t: TFunction<'auth'>, error: Error, fallback: LoginErrorMessage = authErrorMessage): string {
    const key: AuthKey | undefined = CODE_KEYS[loginErrorCode(error)];
    if (key === undefined) {
        return fallback(t, error);
    }
    return t(key);
}

export function cooldownSeconds(error: Error): number | null {
    if (loginErrorCode(error) !== LOGIN_CODE_ERROR.cooldown) {
        return null;
    }
    const meta: Record<string, unknown> | undefined = error instanceof ApiError ? error.problem.meta : undefined;
    const seconds: unknown = meta?.['retryAfterSeconds'];
    return typeof seconds === 'number' && seconds > 0 ? Math.ceil(seconds) : DEFAULT_COOLDOWN_SECONDS;
}
