import type { TFunction } from 'i18next';
import { z } from 'zod';
import { isValidPrice, parsePriceInput } from '../../assets/lib/price-input';
import { isDecimalText } from '../../assets/lib/quantity-decimals';
import { createQuantitySchema } from '../../assets/schemas/position.schema';

export interface ConfirmContributionInput {
    amount: number | null;
    price: string;
    quantity: string;
}

export function createConfirmContributionSchema(
    t: TFunction<'portfolioContribution'>,
    ta: TFunction<'portfolioAssets'>,
    allowedDecimals: number
): z.ZodType<ConfirmContributionInput> {
    return z.object({
        amount: z.number().nullable(),
        price: z
            .string()
            .trim()
            .refine((value: string): boolean => isValidPrice(parsePriceInput(value)), { message: t('confirm.errors.priceInvalid') }),
        quantity: createQuantitySchema(ta, allowedDecimals).refine((value: string): boolean => !isDecimalText(value) || Number(value) > 0, {
            message: t('confirm.errors.quantityRequired')
        })
    });
}
