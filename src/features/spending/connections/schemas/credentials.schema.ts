import type { TFunction } from 'i18next';
import { z } from 'zod';
import type { SaveCredentialsBody } from '../types';

export type CredentialsFormInput = SaveCredentialsBody;

const CLIENT_SECRET: RegExp = /^[\x21-\x7e]{16,256}$/;

export function createCredentialsSchema(t: TFunction<'spendingConnections'>): z.ZodType<CredentialsFormInput> {
    return z.object({
        clientId: z.string().trim().uuid(t('credentials.errors.clientIdInvalid')),
        clientSecret: z
            .string()
            .trim()
            .min(1, t('credentials.errors.clientSecretRequired'))
            .refine((value: string): boolean => value === '' || CLIENT_SECRET.test(value), t('credentials.errors.clientSecretInvalid'))
    });
}
