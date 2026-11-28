import { useMemo, type ReactElement } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { LockKeyhole } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useSession } from '@/app/providers/session-provider';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { usePluggyCredentials, type PluggyCredentialsFlow } from '../lib/use-pluggy-credentials';
import type { FlowAlert } from '../lib/use-credentials-flow';
import { createCredentialsSchema, type CredentialsFormInput } from '../schemas/credentials.schema';

export interface PluggyCredentialsFormProps {
    readonly disabled: boolean;
    readonly onSaved: () => void;
}

function ProviderAlert({ kind }: { readonly kind: FlowAlert }): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    if (kind === 'disabled') {
        return (
            <Alert
                tone="critical"
                title={t('credentials.errors.providerDisabledTitle')}
                detail={t('credentials.errors.providerDisabledDetail')}
            />
        );
    }
    return (
        <Alert
            tone="caution"
            title={t('credentials.errors.providerUnavailableTitle')}
            detail={t('credentials.errors.providerUnavailableDetail')}
        />
    );
}

function SecretFields({
    form,
    disabled
}: {
    readonly form: UseFormReturn<CredentialsFormInput>;
    readonly disabled: boolean;
}): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    return (
        <div className="grid gap-3 sm:grid-cols-2">
            <Field
                label={t('credentials.clientId')}
                autoComplete="off"
                spellCheck={false}
                disabled={disabled}
                placeholder={t('credentials.clientIdPlaceholder')}
                error={form.formState.errors.clientId?.message}
                {...form.register('clientId')}
            />
            <Field
                label={t('credentials.clientSecret')}
                type="password"
                autoComplete="new-password"
                spellCheck={false}
                disabled={disabled}
                error={form.formState.errors.clientSecret?.message}
                {...form.register('clientSecret')}
            />
        </div>
    );
}

function LockLine(): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    return (
        <p className="m-0 flex items-start gap-2 rounded-control bg-surface-muted px-2.5 py-2 text-xs text-content-muted">
            <LockKeyhole className="mt-px size-3.5 shrink-0" aria-hidden="true" />
            <span>{t('script.lockLine')}</span>
        </p>
    );
}

function OwnerForm({ disabled, onSaved }: PluggyCredentialsFormProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const schema: z.ZodType<CredentialsFormInput> = useMemo(() => createCredentialsSchema(t, 'rotate'), [t]);
    const form: UseFormReturn<CredentialsFormInput> = useForm<CredentialsFormInput>({
        resolver: zodResolver(schema),
        mode: 'onTouched',
        defaultValues: { clientId: '', clientSecret: '', itemIds: '' }
    });
    const flow: PluggyCredentialsFlow = usePluggyCredentials(form, onSaved);
    return (
        <form
            noValidate
            autoComplete="off"
            className="flex flex-col gap-3"
            onSubmit={(event): void => void form.handleSubmit(flow.save)(event)}
        >
            <SecretFields form={form} disabled={disabled || flow.saving} />
            <LockLine />
            {flow.alert === null ? null : <ProviderAlert kind={flow.alert} />}
            {flow.message === null ? null : <Alert tone="critical" title={flow.message} />}
            <div className="flex flex-wrap items-center gap-2">
                <Button type="submit" loading={flow.saving} disabled={disabled}>
                    {flow.saving ? t('credentials.testing') : t('script.submit')}
                </Button>
            </div>
        </form>
    );
}

export function PluggyCredentialsForm(props: PluggyCredentialsFormProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const { user } = useSession();
    if (user?.role !== 'owner') {
        return <Alert tone="caution" title={t('credentials.ownerOnly')} />;
    }
    return <OwnerForm {...props} />;
}
