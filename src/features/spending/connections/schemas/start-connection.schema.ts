import type { TFunction } from 'i18next';
import { z } from 'zod';
import { isValidCpf } from '../lib/cpf';

export function createStartConnectionSchema(t: TFunction<'spendingConnections'>): z.ZodType<{ cpf: string }> {
    return z.object({
        cpf: z
            .string()
            .trim()
            .min(1, t('connect.errors.cpfRequired'))
            .refine((value: string): boolean => isValidCpf(value), t('connect.errors.cpfInvalid'))
    });
}

export interface StartConnectionInput {
    readonly cpf: string;
}
