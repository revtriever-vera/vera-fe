import { useMemo, type ReactElement } from 'react';
import { Controller, useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { z } from 'zod';
import { Alert } from '@/shared/ui/alert';
import { DateField } from '@/shared/ui/date-field';
import { useUpdateNetWorthItem } from '../api/use-net-worth-item.mutations';
import { itemName } from '../lib/item-name';
import { useSubmitAlert, type SubmitAlert } from '../lib/use-submit-alert';
import { createEndSchema, type EndFormInput } from '../schemas/net-worth-item.schema';
import { FormModal } from './form-modal';
import type { ItemModalProps } from './update-value-modal';

const FORM_ID: string = 'net-worth-end-form';

function EndDateField({ form, today }: { readonly form: UseFormReturn<EndFormInput>; readonly today: string }): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    return (
        <Controller
            control={form.control}
            name="endedOn"
            render={({ field }): ReactElement => (
                <div className="flex flex-col gap-1.5">
                    <DateField label={t('form.endDate')} value={field.value} max={today} onChange={field.onChange} />
                    {form.formState.errors.endedOn?.message === undefined ? (
                        <p className="text-2xs text-content-subtle">{t('form.endHint')}</p>
                    ) : (
                        <p role="alert" className="text-2xs text-critical">
                            {form.formState.errors.endedOn.message}
                        </p>
                    )}
                </div>
            )}
        />
    );
}

export interface EndItemModalProps extends ItemModalProps {
    readonly today: string;
}

export function EndItemModal({ item, today, onClose }: EndItemModalProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const schema: z.ZodType<EndFormInput> = useMemo((): z.ZodType<EndFormInput> => createEndSchema(t, today), [t, today]);
    const form: UseFormReturn<EndFormInput> = useForm<EndFormInput>({
        resolver: zodResolver(schema),
        mode: 'onTouched',
        defaultValues: { endedOn: today }
    });
    const mutation: ReturnType<typeof useUpdateNetWorthItem> = useUpdateNetWorthItem();
    const { alertMessage, run }: SubmitAlert = useSubmitAlert();
    const submit: () => Promise<void> = form.handleSubmit(async (values: EndFormInput): Promise<void> => {
        if (await run(() => mutation.mutateAsync({ id: item.id, body: { endedOn: values.endedOn } }), 'toasts.ended')) {
            onClose();
        }
    });
    return (
        <FormModal
            formId={FORM_ID}
            title={t('form.endTitle', { name: itemName(t, item) })}
            busy={mutation.isPending}
            submitLabel={t('form.endConfirm')}
            onClose={onClose}
            onSubmit={submit}
        >
            {alertMessage === null ? null : <Alert title={alertMessage} />}
            <EndDateField form={form} today={today} />
        </FormModal>
    );
}
