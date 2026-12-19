import type { TFunction } from 'i18next';
import { z, type ZodObject, type ZodString } from 'zod';

const LOGIN_CODE: RegExp = /^\d{6}$/;
export const LOGIN_CODE_LENGTH: number = 6;

export function createLoginEmailSchema(t: TFunction<'auth'>): ZodObject<{ email: ZodString }> {
    return z.object({ email: z.string().trim().min(1, t('emailRequired')).email(t('emailInvalid')) });
}

export function createLoginCodeSchema(t: TFunction<'auth'>): ZodObject<{ code: ZodString }> {
    return z.object({ code: z.string().trim().regex(LOGIN_CODE, t('codeInvalidFormat')) });
}

export function onlyCodeDigits(value: string): string {
    return value.replace(/\D/g, '').slice(0, LOGIN_CODE_LENGTH);
}

export type LoginEmailInput = z.infer<ReturnType<typeof createLoginEmailSchema>>;
export type LoginCodeInput = z.infer<ReturnType<typeof createLoginCodeSchema>>;
