import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useMemo, type ReactElement } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { ZodObject, ZodString } from 'zod';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { loginCodeErrorMessage, type LoginErrorMessage } from '../lib/login-code-error';
import type { EmailLogin } from '../lib/use-email-login';
import { createLoginEmailSchema, type LoginEmailInput } from '../schemas/email-login.schema';

export interface EmailStepProps {
    readonly email: EmailLogin;
    readonly errorMessage: LoginErrorMessage;
    readonly primary: boolean;
    readonly disabled: boolean;
}

function useEmailForm(email: EmailLogin): UseFormReturn<LoginEmailInput> {
    const { t }: UseTranslationResponse<'auth', undefined> = useTranslation('auth');
    const schema: ZodObject<{ email: ZodString }> = useMemo((): ZodObject<{ email: ZodString }> => createLoginEmailSchema(t), [t]);
    const form: UseFormReturn<LoginEmailInput> = useForm<LoginEmailInput>({
        resolver: zodResolver(schema),
        mode: 'onTouched',
        defaultValues: { email: email.email }
    });
    const returning: boolean = email.email !== '';

    useEffect((): void => {
        if (returning) {
            form.setFocus('email');
        }
    }, [form, returning]);
    return form;
}

export function EmailStep({ email, errorMessage, primary, disabled }: EmailStepProps): ReactElement {
    const { t }: UseTranslationResponse<'auth', undefined> = useTranslation('auth');
    const form: UseFormReturn<LoginEmailInput> = useEmailForm(email);

    return (
        <form
            noValidate
            className="flex flex-col gap-2.5"
            onSubmit={(event): void => {
                void form.handleSubmit((input: LoginEmailInput): void => {
                    email.requestCode(input.email);
                })(event);
            }}
        >
            <Field
                label={t('emailLabel')}
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                placeholder={t('emailPlaceholder')}
                className="h-12 text-base sm:text-sm"
                error={form.formState.errors.email?.message}
                {...form.register('email')}
            />
            {email.error ? <Alert title={loginCodeErrorMessage(t, email.error, errorMessage)} /> : null}
            <SubmitButton email={email} primary={primary} disabled={disabled} />
        </form>
    );
}

function SubmitButton({ email, primary, disabled }: Omit<EmailStepProps, 'errorMessage'>): ReactElement {
    const { t }: UseTranslationResponse<'auth', undefined> = useTranslation('auth');
    return (
        <Button
            type="submit"
            block
            size="lg"
            variant={primary ? 'primary' : 'secondary'}
            className="h-12 text-[15px]"
            loading={email.requesting}
            disabled={disabled}
        >
            {email.requesting ? t('emailSending') : t('emailContinue')}
        </Button>
    );
}
