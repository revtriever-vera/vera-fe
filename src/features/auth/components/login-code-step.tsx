import type { ReactElement } from 'react';
import { Trans, useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { loginCodeErrorMessage, loginErrorCode, type LoginErrorMessage } from '../lib/login-code-error';
import { LOGIN_CODE_ERROR } from '../types';
import type { EmailLogin } from '../lib/use-email-login';
import { LoginCodeForm } from './login-code-form';

export interface LoginCodeStepProps {
    readonly email: EmailLogin;
    readonly errorMessage: LoginErrorMessage;
}

function CodeSentTo({ email }: { readonly email: EmailLogin }): ReactElement {
    const { t }: UseTranslationResponse<'auth', undefined> = useTranslation('auth');
    return (
        <div className="flex flex-col items-start gap-1">
            <h2 className="text-xl font-bold tracking-tight text-content">{t('codeTitle')}</h2>
            <p className="text-sm text-content-muted">
                <Trans
                    i18nKey="codeSentTo"
                    ns="auth"
                    values={{ email: email.email }}
                    components={{ email: <b className="font-semibold break-all text-content" /> }}
                />
            </p>
            <button
                type="button"
                onClick={email.changeEmail}
                className="min-h-6 text-sm font-semibold text-content underline underline-offset-2"
            >
                {t('codeChangeEmail')}
            </button>
            <output className="text-sm font-medium text-content">{email.resent ? t('codeResent') : ''}</output>
        </div>
    );
}

function resendLabel(t: UseTranslationResponse<'auth', undefined>['t'], email: EmailLogin): string {
    if (email.requesting) {
        return t('codeResending');
    }
    if (email.secondsLeft > 0) {
        return t('codeResendIn', { seconds: email.secondsLeft });
    }
    return t('codeResend');
}

function ResendButton({ email, primary }: { readonly email: EmailLogin; readonly primary: boolean }): ReactElement {
    const { t }: UseTranslationResponse<'auth', undefined> = useTranslation('auth');
    return (
        <Button
            variant={primary ? 'primary' : 'ghost'}
            size="lg"
            block
            className="h-12 tabular-nums"
            loading={email.requesting}
            disabled={email.secondsLeft > 0}
            onClick={email.resend}
        >
            {resendLabel(t, email)}
        </Button>
    );
}

export function LoginCodeStep({ email, errorMessage }: LoginCodeStepProps): ReactElement {
    const { t }: UseTranslationResponse<'auth', undefined> = useTranslation('auth');
    const spent: boolean = email.error !== null && loginErrorCode(email.error) === LOGIN_CODE_ERROR.spent;
    return (
        <div className="flex flex-col gap-4">
            <CodeSentTo email={email} />
            {spent && email.error ? <Alert title={loginCodeErrorMessage(t, email.error, errorMessage)} /> : null}
            {spent ? null : <LoginCodeForm email={email} errorMessage={errorMessage} />}
            <div className="flex flex-col gap-1">
                <ResendButton email={email} primary={spent} />
                <p className="text-center text-xs text-content-muted">{t('codeHint')}</p>
            </div>
        </div>
    );
}
