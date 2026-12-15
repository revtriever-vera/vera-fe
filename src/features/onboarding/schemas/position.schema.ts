import type { TFunction } from 'i18next';
import { z } from 'zod';
import type { ConfirmedPosition } from '../types';

export type EditedPosition = Omit<ConfirmedPosition, 'status' | 'institution'> & { institution: string };
export function positionSchema(t: TFunction<'onboarding'>): z.ZodType<EditedPosition> {
    const error = t('positionInvalid');
    const name = z
        .string()
        .trim()
        .max(80, error)
        .regex(/^[^\p{Cc}]*$/u, error);
    return z.object({
        product: name.min(1, error),
        institution: name,
        currency: z.enum(['BRL', 'USD'], { errorMap: () => ({ message: t('positionSelect') }) }),
        amountCents: z
            .number({ invalid_type_error: t('positionAmountError') })
            .int()
            .positive(t('positionAmountError'))
            .max(Math.floor(Number.MAX_SAFE_INTEGER / 50), t('positionAmountError'))
    });
}
