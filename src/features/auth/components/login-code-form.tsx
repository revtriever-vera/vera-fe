import { zodResolver } from '@hookform/resolvers/zod';
import type { TFunction } from 'i18next';
import { useEffect, useMemo, type ReactElement } from 'react';
import { useForm, type UseFormRegisterReturn, type UseFormReturn } from 'react-hook-form';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { ZodObject, ZodString } from 'zod';
import { Alert, type AlertTone } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { loginCodeErrorMessage, loginErrorCode, type LoginErrorMessage } from '../lib/login-code-error';
import { LOGIN_CODE_ERROR } from '../types';
import type { EmailLogin } from '../lib/use-email-login';
import { createLoginCodeSchema, LOGIN_CODE_LENGTH, onlyCodeDigits, type LoginCodeInput } from '../schemas/email-login.schema';

export interface LoginCodeFormProps {
    readonly email: EmailLogin;
    readonly errorMessage: LoginErrorMessage;
}

interface CodeFormState {
    readonly form: UseFormReturn<LoginCodeInput>;
    readonly submit: () => Promise<void>;
    readonly field: UseFormRegisterReturn<'code'>;
}

function useCodeForm(email: EmailLogin): CodeFormState {
    const { t }: UseTranslationResponse<'auth', undefined> = useTranslation('auth');
    const schema: ZodObject<{ code: ZodString }> = useMemo((): ZodObject<{ code: ZodString }> => createLoginCodeSchema(t), [t]);
    const form: UseFormReturn<LoginCodeInput> = useForm<LoginCodeInput>({
        resolver: zodResolver(schema),
        mode: 'onSubmit',
        reValidateMode: 'onChange',
        defaultValues: { code: '' }
    });
    useEffect((): void => {
        if (email.resent) {
            form.clearErrors('code');
        }
    }, [email.resent, form]);
    const submit: () => Promise<void> = form.handleSubmit((input: LoginCodeInput): void => {
        email.verify(input.code);
    });
    const registered: UseFormRegisterReturn<'code'> = form.register('code');
    const field: UseFormRegisterReturn<'code'> = {
        ...registered,
        onChange: async (event: { readonly target: HTMLInputElement; readonly type?: unknown }): Promise<void> => {
            const digits: string = onlyCodeDigits(event.target.value);
            event.target.value = digits;
            email.clearError();
            await registered.onChange(event);
            if (digits.length === LOGIN_CODE_LENGTH && !email.verifying) {
                await submit();
            }
        }
    };
    return { form, submit, field };
}

interface CodeFeedback {
    readonly fieldError: string | null;
    readonly alert: string | null;
    readonly alertTone: AlertTone;
    readonly wrongCode: boolean;
}

function codeFeedback(t: TFunction<'auth'>, error: Error | null, errorMessage: LoginErrorMessage): CodeFeedback {
    if (error === null) {
        return { fieldError: null, alert: null, alertTone: 'critical', wrongCode: false };
    }
    const message: string = loginCodeErrorMessage(t, error, errorMessage);
    const code: string = loginErrorCode(error);
    if (code === LOGIN_CODE_ERROR.invalid) {
        return { fieldError: message, alert: null, alertTone: 'critical', wrongCode: true };
    }
    return { fieldError: null, alert: message, alertTone: code === LOGIN_CODE_ERROR.cooldown ? 'caution' : 'critical', wrongCode: false };
}

export function LoginCodeForm({ email, errorMessage }: LoginCodeFormProps): ReactElement {
    const { t }: UseTranslationResponse<'auth', undefined> = useTranslation('auth');
    const { form, submit, field }: CodeFormState = useCodeForm(email);
    const feedback: CodeFeedback = codeFeedback(t, email.error, errorMessage);

    useEffect((): void => {
        form.setFocus('code', { shouldSelect: feedback.wrongCode });
    }, [form, feedback.wrongCode]);

    return (
        <form
            noValidate
            className="flex flex-col gap-3"
            onSubmit={(event): void => {
                event.preventDefault();
                void submit();
            }}
        >
            <Field
                label={t('codeLabel')}
                inputMode="numeric"
                autoComplete="one-time-code"
                className="h-12 scroll-mb-20 text-center text-xl font-semibold tracking-[0.4em] tabular-nums"
                error={form.formState.errors.code?.message ?? feedback.fieldError ?? undefined}
                {...field}
            />
            {feedback.alert === null ? null : <Alert tone={feedback.alertTone} title={feedback.alert} />}
            <Button type="submit" block size="lg" className="h-12 text-[15px]" loading={email.verifying}>
                {email.verifying ? t('codeSubmitting') : t('codeSubmit')}
            </Button>
        </form>
    );
}
