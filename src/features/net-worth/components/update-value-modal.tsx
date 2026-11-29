import { useMemo, type ReactElement } from 'react';
import { Controller, useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Trans, useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { z } from 'zod';
import { formatIsoDate } from '@/shared/lib/format/date';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Alert } from '@/shared/ui/alert';
import { Money } from '@/shared/ui/money';
import { MoneyInput } from '@/shared/ui/money-input';
import { useAddNetWorthValue } from '../api/use-net-worth-item.mutations';
import { isDebtKind } from '../lib/debt-kinds';
import { itemName } from '../lib/item-name';
import { valueBody } from '../lib/item-form-values';
import { useSubmitAlert, type SubmitAlert } from '../lib/use-submit-alert';
import { createValueSchema, type ValueFormInput } from '../schemas/net-worth-item.schema';
import { NET_WORTH_INPUT_CURRENCY, type NetWorthItem } from '../types';
import { FormModal } from './form-modal';
import { InstallmentsLeftField } from './installment-fields';

export interface ItemModalProps {
    readonly item: NetWorthItem;
    readonly onClose: () => void;
}

const FORM_ID: string = 'net-worth-value-form';

function LastValue({ item, confirming }: { readonly item: NetWorthItem; readonly confirming: boolean }): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const locale: SupportedLocale = useLocale();
    if (confirming) {
        return <>{t('form.confirmHint')}</>;
    }
    return (
        <Trans
            i18nKey="form.updateHint"
            ns="netWorth"
            values={{ date: formatIsoDate(item.valueDate, locale) }}
            components={{ amount: <Money amountMinor={item.informedMinor} currency={NET_WORTH_INPUT_CURRENCY} /> }}
        />
    );
}

function initialValues(item: NetWorthItem, confirming: boolean): ValueFormInput {
    const left: string = item.installmentsLeftNow === null ? '' : String(item.installmentsLeftNow);
    return { valueMinor: confirming ? item.estimatedMinor : null, installmentsLeft: isDebtKind(item.kind) ? left : '' };
}

function useValueForm(item: NetWorthItem, confirming: boolean): UseFormReturn<ValueFormInput> {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const schema: z.ZodType<ValueFormInput> = useMemo((): z.ZodType<ValueFormInput> => createValueSchema(t), [t]);
    return useForm<ValueFormInput>({
        resolver: zodResolver(schema),
        mode: 'onTouched',
        defaultValues: initialValues(item, confirming)
    });
}

interface ValueModalFormProps {
    readonly form: UseFormReturn<ValueFormInput>;
    readonly item: NetWorthItem;
    readonly confirming: boolean;
}

function ValueControl({ form, item, confirming }: ValueModalFormProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    return (
        <Controller
            control={form.control}
            name="valueMinor"
            render={({ field }): ReactElement => (
                <MoneyInput
                    label={confirming ? t('form.confirmValue') : t('form.updateValue')}
                    currency={NET_WORTH_INPUT_CURRENCY}
                    hint={<LastValue item={item} confirming={confirming} />}
                    value={field.value}
                    error={form.formState.errors.valueMinor?.message}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    ref={field.ref}
                />
            )}
        />
    );
}

function ValueModal({ item, onClose, confirming }: ItemModalProps & { readonly confirming: boolean }): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const form: UseFormReturn<ValueFormInput> = useValueForm(item, confirming);
    const mutation: ReturnType<typeof useAddNetWorthValue> = useAddNetWorthValue();
    const { alertMessage, run }: SubmitAlert = useSubmitAlert();
    const submit: () => Promise<void> = form.handleSubmit(async (values: ValueFormInput): Promise<void> => {
        const body: ReturnType<typeof valueBody> = valueBody(values, item.kind);
        if (await run(() => mutation.mutateAsync({ id: item.id, body }), confirming ? 'toasts.confirmed' : 'toasts.updated')) {
            onClose();
        }
    });
    const name: string = itemName(t, item);
    return (
        <FormModal
            formId={FORM_ID}
            title={confirming ? t('form.confirmTitle', { name }) : t('form.updateTitle', { name })}
            busy={mutation.isPending}
            onClose={onClose}
            onSubmit={submit}
        >
            {alertMessage === null ? null : <Alert title={alertMessage} />}
            <ValueControl form={form} item={item} confirming={confirming} />
            {isDebtKind(item.kind) ? (
                <InstallmentsLeftField error={form.formState.errors.installmentsLeft?.message} {...form.register('installmentsLeft')} />
            ) : null}
        </FormModal>
    );
}

export function UpdateValueModal(props: ItemModalProps): ReactElement {
    return <ValueModal {...props} confirming={false} />;
}

export function ConfirmBalanceModal(props: ItemModalProps): ReactElement {
    return <ValueModal {...props} confirming />;
}
