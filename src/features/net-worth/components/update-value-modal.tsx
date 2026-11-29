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
import { itemName } from '../lib/item-name';
import { useSubmitAlert, type SubmitAlert } from '../lib/use-submit-alert';
import { createValueSchema, type ValueFormInput } from '../schemas/net-worth-item.schema';
import { NET_WORTH_INPUT_CURRENCY, type NetWorthItem } from '../types';
import { FormModal } from './form-modal';

export interface ItemModalProps {
    readonly item: NetWorthItem;
    readonly onClose: () => void;
}

const FORM_ID: string = 'net-worth-value-form';

function LastValue({ item }: { readonly item: NetWorthItem }): ReactElement {
    const locale: SupportedLocale = useLocale();
    return (
        <Trans
            i18nKey="form.updateHint"
            ns="netWorth"
            values={{ date: formatIsoDate(item.valueDate, locale) }}
            components={{ amount: <Money amountMinor={item.nativeValueMinor} currency={NET_WORTH_INPUT_CURRENCY} /> }}
        />
    );
}

export function UpdateValueModal({ item, onClose }: ItemModalProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const schema: z.ZodType<ValueFormInput> = useMemo((): z.ZodType<ValueFormInput> => createValueSchema(t), [t]);
    const form: UseFormReturn<ValueFormInput> = useForm<ValueFormInput>({
        resolver: zodResolver(schema),
        mode: 'onTouched',
        defaultValues: { valueMinor: null }
    });
    const mutation: ReturnType<typeof useAddNetWorthValue> = useAddNetWorthValue();
    const { alertMessage, run }: SubmitAlert = useSubmitAlert();
    const submit: () => Promise<void> = form.handleSubmit(async (values: ValueFormInput): Promise<void> => {
        if (await run(() => mutation.mutateAsync({ id: item.id, body: { valueMinor: values.valueMinor ?? 0 } }), 'toasts.updated')) {
            onClose();
        }
    });
    return (
        <FormModal
            formId={FORM_ID}
            title={t('form.updateTitle', { name: itemName(t, item) })}
            busy={mutation.isPending}
            onClose={onClose}
            onSubmit={submit}
        >
            {alertMessage === null ? null : <Alert title={alertMessage} />}
            <Controller
                control={form.control}
                name="valueMinor"
                render={({ field }): ReactElement => (
                    <MoneyInput
                        label={t('form.updateValue')}
                        currency={NET_WORTH_INPUT_CURRENCY}
                        hint={<LastValue item={item} />}
                        value={field.value}
                        error={form.formState.errors.valueMinor?.message}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        ref={field.ref}
                    />
                )}
            />
        </FormModal>
    );
}
