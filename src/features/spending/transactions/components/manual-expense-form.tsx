import { useEffect, useMemo, type ReactElement } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { Controller, useForm, type Control, type UseFormReturn } from 'react-hook-form';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { DateField } from '@/shared/ui/date-field';
import { Field } from '@/shared/ui/field';
import { MoneyInput } from '@/shared/ui/money-input';
import { CategoryPicker } from '../../components/category-picker';
import { SPENDING_CURRENCY } from '../../types';
import type { ManualExpenseWindow } from '../lib/manual-expense-dates';
import type { ManualExpenseSubmit } from '../lib/use-manual-expense-submit';
import { createManualExpenseSchema, MANUAL_EXPENSE_DESCRIPTION_MAX, type ManualExpenseFormInput } from '../schemas/manual-expense.schema';

export interface ManualExpenseFormProps {
    readonly formId: string;
    readonly window: ManualExpenseWindow;
    readonly maxLabel: string;
    readonly onSubmit: ManualExpenseSubmit;
}

function AmountField({ control }: { readonly control: Control<ManualExpenseFormInput> }): ReactElement {
    const { t }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    return (
        <Controller
            control={control}
            name="amountMinor"
            render={({ field, fieldState }): ReactElement => (
                <MoneyInput
                    ref={field.ref}
                    name={field.name}
                    label={t('manualExpense.amountLabel')}
                    currency={SPENDING_CURRENCY}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    error={fieldState.error?.message}
                />
            )}
        />
    );
}

function DayField({
    control,
    window
}: {
    readonly control: Control<ManualExpenseFormInput>;
    readonly window: ManualExpenseWindow;
}): ReactElement {
    const { t }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    return (
        <Controller
            control={control}
            name="date"
            render={({ field, fieldState }): ReactElement => (
                <div className="flex flex-col gap-1.5">
                    <DateField
                        label={t('manualExpense.dateLabel')}
                        value={field.value}
                        min={window.min}
                        max={window.max}
                        today={window.max}
                        onChange={field.onChange}
                    />
                    {fieldState.error?.message === undefined ? null : (
                        <p role="alert" className="text-2xs text-critical">
                            {fieldState.error.message}
                        </p>
                    )}
                </div>
            )}
        />
    );
}

function CategoryField({ control }: { readonly control: Control<ManualExpenseFormInput> }): ReactElement {
    const { t }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    return (
        <Controller
            control={control}
            name="categoryId"
            render={({ field, fieldState }): ReactElement => (
                <div className="flex flex-col gap-1.5">
                    <span aria-hidden="true" className="text-sm font-medium text-content">
                        {t('manualExpense.categoryLabel')}
                    </span>
                    <CategoryPicker
                        value={field.value}
                        onChange={field.onChange}
                        direction="out"
                        allowNone
                        noneLabel={t('manualExpense.categoryAuto')}
                        label={t('manualExpense.categoryLabel')}
                    />
                    <p className={fieldState.error === undefined ? 'text-2xs text-content-subtle' : 'text-2xs text-critical'}>
                        {fieldState.error?.message ?? t('manualExpense.categoryHint')}
                    </p>
                </div>
            )}
        />
    );
}

function useManualExpenseForm(window: ManualExpenseWindow, maxLabel: string): UseFormReturn<ManualExpenseFormInput> {
    const { t }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const schema: z.ZodType<ManualExpenseFormInput> = useMemo(
        (): z.ZodType<ManualExpenseFormInput> => createManualExpenseSchema(t, { window, maxLabel }),
        [t, window, maxLabel]
    );
    const form: UseFormReturn<ManualExpenseFormInput> = useForm<ManualExpenseFormInput>({
        resolver: zodResolver(schema),
        mode: 'onTouched',
        defaultValues: { amountMinor: null, description: '', date: window.max, categoryId: null }
    });
    useEffect((): void => {
        form.setFocus('amountMinor');
    }, [form]);
    return form;
}

export function ManualExpenseForm({ formId, window, maxLabel, onSubmit }: ManualExpenseFormProps): ReactElement {
    const { t }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const form: UseFormReturn<ManualExpenseFormInput> = useManualExpenseForm(window, maxLabel);
    return (
        <form
            id={formId}
            noValidate
            className="flex flex-col gap-4"
            onSubmit={(event): void => {
                void form.handleSubmit(async (input: ManualExpenseFormInput): Promise<void> => onSubmit(input, form))(event);
            }}
        >
            <AmountField control={form.control} />
            <Field
                label={t('manualExpense.descriptionLabel')}
                placeholder={t('manualExpense.descriptionPlaceholder')}
                maxLength={MANUAL_EXPENSE_DESCRIPTION_MAX}
                autoComplete="off"
                error={form.formState.errors.description?.message}
                {...form.register('description')}
            />
            <DayField control={form.control} window={window} />
            <CategoryField control={form.control} />
        </form>
    );
}
