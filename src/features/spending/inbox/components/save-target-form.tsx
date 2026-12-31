import { useMemo, type ReactElement } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch, type UseFormReturn } from 'react-hook-form';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { z } from 'zod';
import { Field } from '@/shared/ui/field';
import { SegmentedControl, type SegmentedOption } from '@/shared/ui/segmented-control';
import type { SelectChoice } from '@/shared/ui/select-menu';
import { InstitutionAvatar } from '../../components/institution-avatar';
import { LabeledSelect } from '../../imports/components/labeled-select';
import type { AccountView } from '../../types';
import {
    SAVE_MODES,
    createSaveTargetSchema,
    defaultSaveTarget,
    toConfirmBody,
    type SaveMode,
    type SaveTargetValues
} from '../schemas/save-target.schema';
import type { InboxConfirmBody, InboxPreview } from '../types';
import { accountInstitutionName } from '../../lib/institution-name';

export interface SaveTargetFormProps {
    readonly formId: string;
    readonly accounts: readonly AccountView[];
    readonly preview: InboxPreview | null;
    readonly onSubmit: (body: InboxConfirmBody) => void;
}

function AccountField({ form, accounts, suggestedId }: AccountFieldProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const choices: readonly SelectChoice[] = accounts.map((account: AccountView): SelectChoice => ({
        value: account.id,
        label: account.name,
        warning: null,
        icon: <InstitutionAvatar name={accountInstitutionName(account) ?? account.name} logoUrl={account.institutionLogoUrl} size="sm" />
    }));
    const selected: string = useWatch({ control: form.control, name: 'accountId' });
    return (
        <Controller
            control={form.control}
            name="accountId"
            render={({ field, fieldState }): ReactElement => (
                <LabeledSelect
                    label={t('save.accountLabel')}
                    value={field.value}
                    choices={choices}
                    placeholder={t('save.accountPlaceholder')}
                    error={fieldState.error?.message}
                    note={selected !== '' && selected === suggestedId ? t('save.suggested') : null}
                    onChange={field.onChange}
                />
            )}
        />
    );
}

interface AccountFieldProps {
    readonly form: UseFormReturn<SaveTargetValues>;
    readonly accounts: readonly AccountView[];
    readonly suggestedId: string | null;
}

function useSaveTargetForm(accounts: readonly AccountView[], preview: InboxPreview | null): UseFormReturn<SaveTargetValues> {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const schema: z.ZodType<SaveTargetValues> = useMemo((): z.ZodType<SaveTargetValues> => createSaveTargetSchema(t), [t]);
    return useForm<SaveTargetValues>({
        resolver: zodResolver(schema),
        mode: 'onTouched',
        defaultValues: defaultSaveTarget(accounts, preview?.suggestedAccountId ?? null, preview?.institution ?? null)
    });
}

export function SaveTargetForm({ formId, accounts, preview, onSubmit }: SaveTargetFormProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const form: UseFormReturn<SaveTargetValues> = useSaveTargetForm(accounts, preview);
    const mode: SaveMode = useWatch({ control: form.control, name: 'mode' });
    const options: readonly SegmentedOption<SaveMode>[] = [
        { value: SAVE_MODES[0], label: t('save.existing') },
        { value: SAVE_MODES[1], label: t('save.new') }
    ];
    const submit: ReturnType<typeof form.handleSubmit> = form.handleSubmit((values: SaveTargetValues): void => {
        onSubmit(toConfirmBody(values));
    });
    return (
        <form id={formId} noValidate onSubmit={(event): void => void submit(event)} className="flex flex-col gap-3">
            {accounts.length === 0 ? null : (
                <Controller
                    control={form.control}
                    name="mode"
                    render={({ field }): ReactElement => (
                        <SegmentedControl label={t('save.modeLabel')} options={options} value={field.value} onChange={field.onChange} />
                    )}
                />
            )}
            {mode === 'existing' ? (
                <AccountField form={form} accounts={accounts} suggestedId={preview?.suggestedAccountId ?? null} />
            ) : (
                <Field
                    label={t('save.nameLabel')}
                    placeholder={t('save.namePlaceholder')}
                    autoComplete="off"
                    error={form.formState.errors.newAccountName?.message}
                    {...form.register('newAccountName')}
                />
            )}
        </form>
    );
}
