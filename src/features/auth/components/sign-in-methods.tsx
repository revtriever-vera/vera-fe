import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Alert } from '@/shared/ui/alert';
import type { LoginErrorMessage } from '../lib/login-code-error';
import type { EmailLogin } from '../lib/use-email-login';
import type { ProviderAvailability } from '../lib/use-provider-availability';
import type { SocialLogin } from '../lib/use-social-login';
import { EMAIL_LOGIN_STEP } from '../types';
import { EmailStep } from './email-step';
import { LoginCodeStep } from './login-code-step';
import { SocialButtons } from './social-buttons';

export interface SignInMethodsProps {
    readonly providers: ProviderAvailability;
    readonly login: SocialLogin;
    readonly email: EmailLogin;
    readonly errorMessage: LoginErrorMessage;
    readonly showFacebook?: boolean;
}

function OrDivider(): ReactElement {
    const { t }: UseTranslationResponse<'auth', undefined> = useTranslation('auth');
    return (
        <div className="my-1 flex items-center gap-3 text-xs text-content-muted">
            <span className="h-px flex-1 bg-border" aria-hidden="true" />
            {t('orDivider')}
            <span className="h-px flex-1 bg-border" aria-hidden="true" />
        </div>
    );
}

export function SignInMethods({ providers, login, email, errorMessage, showFacebook = true }: SignInMethodsProps): ReactElement {
    const { t }: UseTranslationResponse<'auth', undefined> = useTranslation('auth');
    const hasSocial: boolean = providers.google || (showFacebook && providers.facebook);
    const socialFailed: boolean = providers.googleFailed || (showFacebook && providers.facebookFailed);

    if (email.step === EMAIL_LOGIN_STEP.code) {
        return <LoginCodeStep email={email} errorMessage={errorMessage} />;
    }
    return (
        <div className="flex flex-col gap-2.5">
            {login.error ? <Alert title={errorMessage(t, login.error)} /> : null}
            <SocialButtons providers={providers} login={login} showFacebook={showFacebook} />
            {hasSocial ? <OrDivider /> : null}
            <EmailStep email={email} errorMessage={errorMessage} primary={!hasSocial} disabled={login.pending} />
            {socialFailed ? <p className="text-center text-xs text-content-muted">{t('socialBlockedHint')}</p> : null}
        </div>
    );
}
