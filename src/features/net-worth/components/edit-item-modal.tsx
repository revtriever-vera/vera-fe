import { useMemo, type ReactElement } from 'react';
import { Controller, useForm, useWatch, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { z } from 'zod';
import { useModules } from '@/app/providers/use-modules';
import { Alert } from '@/shared/ui/alert';
import { Field } from '@/shared/ui/field';
import { useUpdateNetWorthItem } from '../api/use-net-worth-item.mutations';
import { isDebtKind, isLinkableKind } from '../lib/debt-kinds';
import { editItemBody } from '../lib/item-form-values';
import { itemName } from '../lib/item-name';
import { useNetWorthPeople, type NetWorthPeople } from '../lib/net-worth-people';
import { useSubmitAlert, type SubmitAlert } from '../lib/use-submit-alert';
import { createEditSchema, type EditFormInput } from '../schemas/net-worth-item.schema';
import { HOLDER_WHOLE_ACCOUNT, NO_SERIES, type NetWorthItem } from '../types';
import { FormModal } from './form-modal';
import { HolderSelectField } from './holder-select-field';
import { InstallmentMinorField } from './installment-fields';
import { SeriesSelectField } from './series-select-field';
import type { ItemModalProps } from './update-value-modal';

const FORM_ID: string = 'net-worth-edit-form';

type EditForm = UseFormReturn<EditFormInput>;

function initialSeries(item: NetWorthItem): string {
    return item.linkBroken ? NO_SERIES : (item.recurringSeriesId ?? NO_SERIES);
}

function useEditForm(item: NetWorthItem): EditForm {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const schema: z.ZodType<EditFormInput> = useMemo((): z.ZodType<EditFormInput> => createEditSchema(t), [t]);
    return useForm<EditFormInput>({
        resolver: zodResolver(schema),
        mode: 'onTouched',
        defaultValues: {
            name: itemName(t, item),
            holder: item.holderUserId ?? HOLDER_WHOLE_ACCOUNT,
            installmentMinor: item.installmentMinor,
            recurringSeriesId: initialSeries(item)
        }
    });
}

function DebtFields({ form, item }: { readonly form: EditForm; readonly item: NetWorthItem }): ReactElement | null {
    const { modules } = useModules();
    const seriesId: string = useWatch({ control: form.control, name: 'recurringSeriesId' });
    if (!isDebtKind(item.kind)) {
        return null;
    }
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
            {modules.spending && isLinkableKind(item.kind) ? (
                <SeriesSelectField
                    value={seriesId}
                    onChange={(next: string): void => {
                        form.setValue('recurringSeriesId', next, { shouldDirty: true });
                    }}
                />
            ) : null}
        </>
    );
}

export function EditItemModal({ item, onClose }: ItemModalProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const { multi }: NetWorthPeople = useNetWorthPeople();
    const form: EditForm = useEditForm(item);
    const holder: string = useWatch({ control: form.control, name: 'holder' });
    const mutation: ReturnType<typeof useUpdateNetWorthItem> = useUpdateNetWorthItem();
    const { alertMessage, run }: SubmitAlert = useSubmitAlert();
    const submit: () => Promise<void> = form.handleSubmit(async (values: EditFormInput): Promise<void> => {
        const body: ReturnType<typeof editItemBody> = editItemBody(values, { defaultName: t(`kinds.${item.kind}`), multi, item });
        if (await run(() => mutation.mutateAsync({ id: item.id, body }), 'toasts.edited')) {
            onClose();
        }
    });
    return (
        <FormModal
            formId={FORM_ID}
            title={t('form.editTitle', { name: itemName(t, item) })}
            busy={mutation.isPending}
            onClose={onClose}
            onSubmit={submit}
        >
            {alertMessage === null ? null : <Alert title={alertMessage} />}
            <Field label={t('form.name')} autoComplete="off" error={form.formState.errors.name?.message} {...form.register('name')} />
            <HolderSelectField
                value={holder}
                onChange={(next: string): void => {
                    form.setValue('holder', next, { shouldDirty: true });
                }}
            />
            <DebtFields form={form} item={item} />
        </FormModal>
    );
}
