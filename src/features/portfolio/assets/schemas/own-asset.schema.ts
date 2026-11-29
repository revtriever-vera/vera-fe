import type { TFunction } from 'i18next';
import { z } from 'zod';
import { isTicker, MAX_ASSET_NAME_LENGTH, normalizeTicker } from '../lib/own-asset';
import type { RegisterAssetKind } from '../types';

export interface OwnAssetFormInput {
    symbol: string;
    name: string;
    kind: RegisterAssetKind;
}

export function createOwnAssetSchema(t: TFunction<'portfolioAssets'>): z.ZodType<OwnAssetFormInput> {
    return z.object({
        symbol: z
            .string()
            .trim()
            .min(1, t('register.errors.symbolRequired'))
            .refine((value: string): boolean => value === '' || isTicker(value), { message: t('register.errors.symbolInvalid') })
            .transform(normalizeTicker),
        name: z.string().trim().min(1, t('register.errors.nameRequired')).max(MAX_ASSET_NAME_LENGTH, t('register.errors.nameTooLong')),
        kind: z.enum(['stock', 'etf', 'reit', 'crypto'])
    });
}
