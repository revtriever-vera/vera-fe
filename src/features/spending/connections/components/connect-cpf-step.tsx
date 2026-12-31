import { useEffect, useMemo, useState, type ChangeEvent, type ReactElement } from 'react';
import { useForm, type UseFormRegisterReturn, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ShieldCheck } from 'lucide-react';
import type { UseMutationResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { z } from 'zod';
import { ApiError } from '@/shared/lib/api/api-error';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { InstitutionAvatar } from '../../components/institution-avatar';
import { spendingErrorMessage } from '../../lib/spending-error-message';
import type { ConnectionView } from '../../types';
import { useStartConnection } from '../api/use-start-connection.mutation';
import { digitsOnly, formatCpf } from '../lib/cpf';
import { navigateToExternalUrl, safeHttpsUrl } from '../lib/external-navigation';
import { createStartConnectionSchema, type StartConnectionInput } from '../schemas/start-connection.schema';
import { INSTITUTION_AVAILABILITY, type ConnectionAuthorizationResponse, type InstitutionView, type StartConnectionBody } from '../types';

export interface ConnectCpfStepProps {
    readonly formId: string;
    readonly institution: InstitutionView;
    readonly hasActiveConnection: boolean;
    readonly onChangeBank: () => void;
    readonly onBusyChange: (busy: boolean) => void;
    readonly onStartedWithoutRedirect: (connection: ConnectionView) => void;
    readonly onConflict: (bankName: string) => void;
}

interface StartSubmitState {
    readonly pending: boolean;
    readonly error: Error | null;
    readonly submit: (input: StartConnectionInput) => Promise<void>;
}

const INVALID_CPF_CODE: string = 'connections.invalid_cpf';
const CREATION_IN_PROGRESS_CODE: string = 'connections.creation_in_progress';
const PROVIDER_DISABLED_CODE: string = 'connections.provider_disabled';

function SelectedBankBar({
    institution,
    disabled,
    onChangeBank
}: {
    readonly institution: InstitutionView;
    readonly disabled: boolean;
    readonly onChangeBank: () => void;
}): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    return (
        <div className="flex items-center justify-between gap-3 rounded-control border border-border bg-surface-muted px-3 py-2">
            <span className="flex min-w-0 items-center gap-3">
                <InstitutionAvatar name={institution.name} logoUrl={institution.logoUrl} size="md" />
                <span className="break-words text-sm font-semibold text-content">{institution.name}</span>
            </span>
            <Button type="button" variant="ghost" size="sm" onClick={onChangeBank} disabled={disabled}>
                {t('connect.changeBank')}
            </Button>
        </div>
    );
}

function AuthorizationNotice(): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    return (
        <div className="flex flex-col gap-2 rounded-card border border-border bg-surface-muted p-3 text-sm text-content">
            <div className="flex items-center gap-2 font-medium text-content">
                <ShieldCheck className="size-4 shrink-0 text-accent-strong" aria-hidden="true" />
                <span>{t('connect.noticeTitle')}</span>
            </div>
            <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5 text-xs leading-relaxed text-content-muted">
                <li>{t('connect.noticeReadOnly')}</li>
                <li>{t('connect.noticeCelcoin')}</li>
                <li>{t('connect.noticeSameTab')}</li>
            </ul>
        </div>
    );
}

function SubmitErrorAlert({ error }: { readonly error: Error }): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const { t: ts }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    if (error instanceof ApiError && error.problem.type === PROVIDER_DISABLED_CODE) {
        return <Alert tone="caution" title={t('connect.providerDisabledTitle')} detail={t('connect.providerDisabledDetail')} />;
    }
    return <Alert tone="critical" title={spendingErrorMessage(ts, error)} />;
}

function CpfInput({ form, disabled }: { readonly form: UseFormReturn<StartConnectionInput>; readonly disabled: boolean }): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const registration: UseFormRegisterReturn<'cpf'> = form.register('cpf');
    const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
        event.target.value = formatCpf(event.target.value);
        void registration.onChange(event);
    };
    return (
        <Field
            label={t('connect.cpfLabel')}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            spellCheck={false}
            maxLength={14}
            disabled={disabled}
            placeholder={t('connect.cpfPlaceholder')}
            hint={t('connect.cpfHint')}
            className="text-base tabular-nums sm:text-sm"
            error={form.formState.errors.cpf?.message}
            name={registration.name}
            ref={registration.ref}
            onBlur={registration.onBlur}
            onChange={handleChange}
        />
    );
}

function handleStartFailure(
    caught: unknown,
    bankName: string,
    deps: {
        readonly form: UseFormReturn<StartConnectionInput>;
        readonly ts: UseTranslationResponse<'spending', undefined>['t'];
        readonly onConflict: (name: string) => void;
        readonly setSubmitError: (error: Error) => void;
    }
): void {
    const error: Error = caught instanceof Error ? caught : new Error('unknown');
    const code: string | null = error instanceof ApiError ? error.problem.type : null;
    if (code === INVALID_CPF_CODE) {
        deps.form.setError('cpf', { message: spendingErrorMessage(deps.ts, error) });
        deps.form.setFocus('cpf');
        return;
    }
    if (code === CREATION_IN_PROGRESS_CODE) {
        deps.form.reset({ cpf: '' });
        deps.onConflict(bankName);
        return;
    }
    deps.setSubmitError(error);
}

function useStartSubmit(
    form: UseFormReturn<StartConnectionInput>,
    institution: InstitutionView,
    onStartedWithoutRedirect: (connection: ConnectionView) => void,
    onConflict: (bankName: string) => void
): StartSubmitState {
    const { t: ts }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const start: UseMutationResult<ConnectionAuthorizationResponse, ApiError, StartConnectionBody> = useStartConnection();
    const [submitError, setSubmitError] = useState<Error | null>(null);

    const submit = async (input: StartConnectionInput): Promise<void> => {
        setSubmitError(null);
        try {
            const response: ConnectionAuthorizationResponse = await start.mutateAsync({
                connectorId: institution.id,
                cpf: digitsOnly(input.cpf)
            });
            form.reset({ cpf: '' });
            start.reset();
            const safeUrl: string | null = safeHttpsUrl(response.authorizationUrl);
            if (safeUrl !== null) {
                navigateToExternalUrl(safeUrl);
                return;
            }
            onStartedWithoutRedirect(response.connection);
        } catch (caught: unknown) {
            start.reset();
            handleStartFailure(caught, institution.name, { form, ts, onConflict, setSubmitError });
        }
    };

    return { pending: start.isPending, error: submitError, submit };
}

function BankWarnings({
    institution,
    hasActiveConnection
}: {
    readonly institution: InstitutionView;
    readonly hasActiveConnection: boolean;
}): ReactElement | null {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const unstable: boolean = institution.availability === INSTITUTION_AVAILABILITY.unstable;
    if (!unstable && !hasActiveConnection) {
        return null;
    }
    return (
        <>
            {unstable ? <Alert tone="caution" title={t('connect.unstableNotice', { bank: institution.name })} /> : null}
            {hasActiveConnection ? <Alert tone="caution" title={t('connect.existing.activeWarning', { bank: institution.name })} /> : null}
        </>
    );
}

export function ConnectCpfStep(props: ConnectCpfStepProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const { onBusyChange } = props;
    const schema: z.ZodType<StartConnectionInput> = useMemo((): z.ZodType<StartConnectionInput> => createStartConnectionSchema(t), [t]);
    const form: UseFormReturn<StartConnectionInput> = useForm<StartConnectionInput>({
        resolver: zodResolver(schema),
        mode: 'onTouched',
        defaultValues: { cpf: '' }
    });
    const flow: StartSubmitState = useStartSubmit(form, props.institution, props.onStartedWithoutRedirect, props.onConflict);
    const busy: boolean = flow.pending || form.formState.isSubmitting;
    useEffect((): void => {
        onBusyChange(busy);
    }, [busy, onBusyChange]);
    useEffect(
        (): (() => void) => (): void => {
            form.reset({ cpf: '' });
        },
        [form]
    );
    return (
        <form
            id={props.formId}
            noValidate
            autoComplete="off"
            className="flex flex-col gap-4"
            onSubmit={(event): void => void form.handleSubmit(flow.submit)(event)}
        >
            <SelectedBankBar institution={props.institution} disabled={busy} onChangeBank={props.onChangeBank} />
            <BankWarnings institution={props.institution} hasActiveConnection={props.hasActiveConnection} />
            <CpfInput form={form} disabled={busy} />
            <AuthorizationNotice />
            {flow.error === null ? null : <SubmitErrorAlert error={flow.error} />}
        </form>
    );
}
