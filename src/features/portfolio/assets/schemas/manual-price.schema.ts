import type { TFunction } from 'i18next';
import { z } from 'zod';
import type { ManualPriceCurrency } from '../../types';
import { isValidPrice, parsePriceInput } from '../lib/price-input';

export interface ManualPriceFormInput {
    price: string;
    currency: ManualPriceCurrency;
    priceDate: string | null;
}

export function createManualPriceSchema(t: TFunction<'portfolioAssets'>): z.ZodType<ManualPriceFormInput> {
    return z.object({
        price: z
            .string()
            .trim()
            .min(1, t('manualPrice.errors.priceRequired'))
            .refine((value: string): boolean => value === '' || isValidPrice(parsePriceInput(value)), {
                message: t('manualPrice.errors.priceInvalid')
            }),
        currency: z.enum(['BRL', 'USD']),
        priceDate: z
            .string()
            .nullable()
            .refine((value: string | null): boolean => value !== null, { message: t('manualPrice.errors.dateRequired') })
    });
}
