import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Controller, useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { MoneyInput } from '@/shared/ui/money-input';
import type { ConfirmedPosition, PreviewRow } from '../../types';
import { positionSchema, type EditedPosition } from '../../schemas/position.schema';

export interface EditorProps {
    readonly row: PreviewRow;
    readonly onSave: (position: ConfirmedPosition) => void;
    readonly onCancel: () => void;
}
function CurrencySelect({ form }: { readonly form: UseFormReturn<EditedPosition> }): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const error: string | undefined = form.formState.errors.currency?.message;
    return (
        <>
            <label className="flex flex-col gap-1">
                {t('positionCurrency')}
                <select
                    className="min-h-11 rounded-control border border-border px-2 text-base"
                    aria-invalid={!!error}
                    aria-describedby={error ? 'position-currency-error' : undefined}
                    {...form.register('currency')}
                >
                    <option value="">{t('positionSelect')}</option>
                    <option value="BRL">{t('positionBRL')}</option>
                    <option value="USD">{t('positionUSD')}</option>
                </select>
            </label>
            {error ? (
                <p role="alert" id="position-currency-error">
                    {error}
                </p>
            ) : null}
        </>
    );
}
function Amount({ form }: { readonly form: UseFormReturn<EditedPosition> }): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const currency: string = form.watch('currency');
    return (
        <>
            <CurrencySelect form={form} />
            {currency ? (
                <Controller
                    name="amountCents"
                    control={form.control}
                    render={({ field, fieldState }) => (
                        <MoneyInput
                            {...field}
                            value={field.value || null}
                            label={t('positionAmount')}
                            currency={currency}
                            error={fieldState.error?.message}
                        />
                    )}
                />
            ) : null}
        </>
    );
}
export function PositionEditor({ row, onSave, onCancel }: EditorProps): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const form: UseFormReturn<EditedPosition> = useForm<EditedPosition>({
        mode: 'onTouched',
        resolver: zodResolver(positionSchema(t)),
        defaultValues: {
            product: row.product ?? '',
            institution: row.institution ?? '',
            currency: row.currency ?? undefined,
            amountCents: row.amountCents ?? 0
        }
    });
    const save = (values: EditedPosition): void => {
        onSave({ ...values, status: 'ready', institution: values.institution || null });
    };
    const errors: UseFormReturn<EditedPosition>['formState']['errors'] = form.formState.errors;
    return (
        <form
            className="flex flex-col gap-3 [&_input]:min-h-11 [&_input]:text-base [&_input:focus-visible]:outline-2 [&_input:focus-visible]:outline-accent-strong"
            noValidate
            onSubmit={(event) => {
                void form.handleSubmit(save)(event);
            }}
        >
            <Field label={t('positionProduct')} maxLength={80} error={errors.product?.message} {...form.register('product')} />
            <Field label={t('positionInstitution')} maxLength={80} error={errors.institution?.message} {...form.register('institution')} />
            <Amount form={form} />
            <div className="flex flex-wrap gap-2">
                <Button type="submit" size="lg">
                    {t('positionApply')}
                </Button>
                <Button variant="ghost" size="lg" onClick={onCancel}>
                    {t('positionCancel')}
                </Button>
            </div>
        </form>
    );
}
