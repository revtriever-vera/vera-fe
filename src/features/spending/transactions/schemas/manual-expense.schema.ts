import type { TFunction } from 'i18next';
import { z } from 'zod';
import type { ManualExpenseWindow } from '../lib/manual-expense-dates';

export const MANUAL_EXPENSE_MAX_MINOR: number = 100_000_000;
export const MANUAL_EXPENSE_DESCRIPTION_MAX: number = 60;

export interface ManualExpenseFormInput {
    amountMinor: number | null;
    description: string;
    date: string | null;
    categoryId: string | null;
}

export interface ManualExpenseSchemaContext {
    readonly window: ManualExpenseWindow;
    readonly maxLabel: string;
}

function inWindow(date: string | null, window: ManualExpenseWindow): boolean {
    return date !== null && date >= window.min && date <= window.max;
}

export function createManualExpenseSchema(
    t: TFunction<'spending'>,
    context: ManualExpenseSchemaContext
): z.ZodType<ManualExpenseFormInput> {
    return z.object({
        amountMinor: z
            .number()
            .int()
            .nullable()
            .refine((value: number | null): boolean => value !== null && value > 0, { message: t('manualExpense.amountRequired') })
            .refine((value: number | null): boolean => (value ?? 0) <= MANUAL_EXPENSE_MAX_MINOR, {
                message: t('manualExpense.amountTooLarge', { max: context.maxLabel })
            }),
        description: z
            .string()
            .trim()
            .min(1, t('manualExpense.descriptionRequired'))
            .max(MANUAL_EXPENSE_DESCRIPTION_MAX, t('manualExpense.descriptionTooLong', { max: MANUAL_EXPENSE_DESCRIPTION_MAX })),
        date: z
            .string()
            .nullable()
            .refine((value: string | null): boolean => inWindow(value, context.window), { message: t('manualExpense.dateOutOfRange') }),
        categoryId: z.string().nullable()
    });
}
