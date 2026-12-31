import { useId, useState, type ReactElement } from 'react';
import { ChevronDown } from 'lucide-react';
import { Controller, useWatch, type UseFormReturn } from 'react-hook-form';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Alert } from '@/shared/ui/alert';
import { DateField } from '@/shared/ui/date-field';
import { Field } from '@/shared/ui/field';
import { MoneyInput } from '@/shared/ui/money-input';
import { isDebtKind } from '../lib/debt-kinds';
import type { ItemFormState } from '../lib/use-item-form';
import type { ItemFormInput } from '../schemas/net-worth-item.schema';
import { NET_WORTH_INPUT_CURRENCY, type NetWorthKind } from '../types';
import { HolderSelectField } from './holder-select-field';
import { InstallmentMinorField, InstallmentsLeftField } from './installment-fields';
import { KindHint } from './kind-hint';

export const ITEM_FORM_ID: string = 'net-worth-item-form';

type FormApi = UseFormReturn<ItemFormInput>;

function ValueField({ form, kind }: { readonly form: FormApi; readonly kind: NetWorthKind }): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    return (
        <Controller
            control={form.control}
            name="valueMinor"
            render={({ field, fieldState }): ReactElement => (
                <MoneyInput
                    label={t('form.value')}
                    currency={NET_WORTH_INPUT_CURRENCY}
                    hint={<KindHint kind={kind} />}
                    value={field.value}
                    error={fieldState.isDirty || form.formState.isSubmitted ? fieldState.error?.message : undefined}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    ref={field.ref}
                />
            )}
        />
    );
}

function DateControl({ form, today }: { readonly form: FormApi; readonly today: string }): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    return (
        <Controller
            control={form.control}
            name="valueDate"
            render={({ field }): ReactElement => (
                <div className="flex flex-col gap-1.5">
                    <DateField label={t('form.date')} value={field.value} max={today} onChange={field.onChange} />
                    {form.formState.errors.valueDate?.message === undefined ? null : (
                        <p role="alert" className="text-2xs text-critical">
                            {form.formState.errors.valueDate.message}
                        </p>
                    )}
                </div>
            )}
        />
    );
}

function DebtInstallments({ form }: { readonly form: FormApi }): ReactElement {
    return (
        <>
            <Controller
                control={form.control}
                name="installmentMinor"
                render={({ field }): ReactElement => (
                    <InstallmentMinorField
                        value={field.value}
                        error={form.formState.errors.installmentMinor?.message}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                    />
                )}
            />
            <InstallmentsLeftField error={form.formState.errors.installmentsLeft?.message} {...form.register('installmentsLeft')} />
        </>
    );
}

function hasHiddenError(errors: FormApi['formState']['errors']): boolean {
    return [errors.name, errors.valueDate, errors.installmentMinor, errors.installmentsLeft].some(
        (error: unknown): boolean => error !== undefined
    );
}

function MoreOptions({ form, today, kind }: { readonly form: FormApi; readonly today: string; readonly kind: NetWorthKind }): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const [userOpen, setUserOpen] = useState<boolean>(false);
    const panelId: string = useId();
    const holder: string = useWatch({ control: form.control, name: 'holder' });
    const errors: FormApi['formState']['errors'] = form.formState.errors;
    const open: boolean = userOpen || hasHiddenError(errors);
    return (
        <div className="flex flex-col gap-3">
            <button
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={(): void => {
                    setUserOpen(!open);
                }}
                className="inline-flex min-h-9 items-center gap-1 self-start text-sm font-semibold text-content-muted hover:text-content"
            >
                <ChevronDown
                    aria-hidden="true"
                    className={cn('size-4 transition-transform motion-reduce:transition-none', open && 'rotate-180')}
                />
                {t('form.moreOptions')}
            </button>
            <div id={panelId} hidden={!open} className="flex flex-col gap-4">
                {isDebtKind(kind) ? <DebtInstallments form={form} /> : null}
                <Field label={t('form.name')} autoComplete="off" error={errors.name?.message} {...form.register('name')} />
                <DateControl form={form} today={today} />
                <HolderSelectField
                    value={holder}
                    onChange={(next: string): void => {
                        form.setValue('holder', next, { shouldDirty: true });
                    }}
                />
            </div>
        </div>
    );
}

export function ItemForm({ state, kind }: { readonly state: ItemFormState; readonly kind: NetWorthKind }): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    return (
        <form
            id={ITEM_FORM_ID}
            noValidate
            className="flex flex-col gap-4"
            onSubmit={(event): void => {
                event.preventDefault();
                void state.submit();
            }}
        >
            {state.alertMessage === null ? null : <Alert title={state.alertMessage} />}
            <ValueField form={state.form} kind={kind} />
            <MoreOptions form={state.form} today={state.today} kind={kind} />
            <button
                type="button"
                onClick={(): void => {
                    state.pick(null);
                }}
                className="inline-flex min-h-9 items-center self-start text-sm font-semibold text-accent-strong underline-offset-4 hover:underline"
            >
                {t('form.changeKind')}
            </button>
        </form>
    );
}
