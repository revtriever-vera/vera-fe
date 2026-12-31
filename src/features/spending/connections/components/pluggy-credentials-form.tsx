import { useMemo, type ClipboardEvent, type ReactElement } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { LockKeyhole } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useSession } from '@/app/providers/session-provider';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { usePluggyCredentials, type PluggyCredentialsFlow, type FlowAlert } from '../lib/use-pluggy-credentials';
import { parseCredentials } from '../lib/parse-credentials';
import { EXAMPLE_CLIENT_ID, EXAMPLE_CLIENT_SECRET } from '../lib/dev-example';
import { createCredentialsSchema, type CredentialsFormInput } from '../schemas/credentials.schema';

export interface PluggyCredentialsFormProps {
    readonly disabled: boolean;
    readonly onSaved: () => void;
    readonly mode?: 'full' | 'rotate';
    readonly onCancel?: () => void;
    readonly onStart?: () => void;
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

function pasteKeys(form: UseFormReturn<CredentialsFormInput>, event: ClipboardEvent<HTMLInputElement>): void {
    const keys: Partial<CredentialsFormInput> | null = parseCredentials(event.clipboardData.getData('text'));
    if (keys === null) {
        return;
    }
    event.preventDefault();
    if (keys.clientId !== undefined) {
        form.setValue('clientId', keys.clientId, { shouldDirty: true, shouldValidate: true });
    }
    if (keys.clientSecret !== undefined) {
        form.setValue('clientSecret', keys.clientSecret, { shouldDirty: true, shouldValidate: true });
    }
}

interface SecretFieldsProps {
    readonly form: UseFormReturn<CredentialsFormInput>;
    readonly onStart: (() => void) | undefined;
    readonly disabled: boolean;
}

function SecretFields({ form, onStart, disabled }: SecretFieldsProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const paste = (event: ClipboardEvent<HTMLInputElement>): void => {
        pasteKeys(form, event);
    };
    return (
        <div className="grid gap-3 sm:grid-cols-2">
            <Field
                label={t('credentials.clientId')}
                autoComplete="off"
                className="min-h-11 text-base sm:text-sm"
                onFocus={onStart}
                onPaste={paste}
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
                className="min-h-11 text-base sm:text-sm"
                onFocus={onStart}
                onPaste={paste}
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

interface ActionsProps extends Pick<PluggyCredentialsFormProps, 'mode' | 'onCancel' | 'disabled'> {
    readonly busy: boolean;
    readonly form: UseFormReturn<CredentialsFormInput>;
}

function Actions({ mode, onCancel, disabled, busy, form }: ActionsProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const save: 'credentials.submit' | 'script.submit' = mode === 'full' ? 'credentials.submit' : 'script.submit';
    const submit: 'credentials.rotateSubmit' | 'credentials.submit' | 'script.submit' =
        mode === 'rotate' ? 'credentials.rotateSubmit' : save;
    return (
        <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" className="min-h-11" loading={busy} disabled={disabled || busy}>
                {busy ? t('credentials.testing') : t(submit)}
            </Button>
            {onCancel ? (
                <Button type="button" variant="ghost" onClick={onCancel} disabled={busy}>
                    {t('credentials.cancel')}
                </Button>
            ) : null}
            {import.meta.env.DEV && mode === 'full' ? (
                <Button
                    type="button"
                    variant="ghost"
                    disabled={busy}
                    onClick={(): void => {
                        form.setValue('clientId', EXAMPLE_CLIENT_ID);
                        form.setValue('clientSecret', EXAMPLE_CLIENT_SECRET);
                    }}
                >
                    {t('credentials.fillExample')}
                </Button>
            ) : null}
        </div>
    );
}

function OwnerForm({ disabled, onSaved, onStart, ...actions }: PluggyCredentialsFormProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const schema: z.ZodType<CredentialsFormInput> = useMemo(() => createCredentialsSchema(t), [t]);
    const form: UseFormReturn<CredentialsFormInput> = useForm<CredentialsFormInput>({
        resolver: zodResolver(schema),
        mode: 'onTouched',
        defaultValues: { clientId: '', clientSecret: '' }
    });
    const flow: PluggyCredentialsFlow = usePluggyCredentials(form, onSaved);
    return (
        <form
            noValidate
            autoComplete="off"
            className="flex flex-col gap-3"
            onSubmit={(event): void => void form.handleSubmit(flow.save)(event)}
        >
            <p className="text-sm text-content-muted">
                {t(actions.mode === 'rotate' ? 'credentials.rotateIntro' : 'credentials.formIntro')}
            </p>
            <SecretFields onStart={onStart} form={form} disabled={disabled || flow.saving} />
            <LockLine />
            {flow.alert === null ? null : <ProviderAlert kind={flow.alert} />}
            {flow.message === null ? null : <Alert tone="critical" title={flow.message} />}
            <Actions {...actions} form={form} busy={flow.saving} disabled={disabled} />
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
