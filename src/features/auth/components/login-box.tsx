import { useEffect, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { track } from '@/shared/lib/analytics';
import { Alert } from '@/shared/ui/alert';
import { BrandLogo } from '@/shared/ui/brand-logo';
import { authErrorMessage } from '../lib/auth-error-message';
import { useEmailLogin, type EmailLogin } from '../lib/use-email-login';
import { useProviderAvailability, type ProviderAvailability } from '../lib/use-provider-availability';
import { useSocialLogin, type SocialLogin } from '../lib/use-social-login';
import { LegalNote } from './legal-note';
import { SignInMethods } from './sign-in-methods';

interface LoginBoxProps {
    readonly accountDeleted?: boolean;
    readonly accountLeft?: boolean;
}

export function LoginBox({ accountDeleted = false, accountLeft = false }: LoginBoxProps): ReactElement {
    const { t }: UseTranslationResponse<'auth', undefined> = useTranslation('auth');
    const providers: ProviderAvailability = useProviderAvailability();
    const login: SocialLogin = useSocialLogin();
    const email: EmailLogin = useEmailLogin();

    useEffect((): void => {
        track('auth_screen_viewed');
    }, []);

    return (
        <div className="w-full max-w-[380px]">
            <div className="flex justify-center">
                <BrandLogo size="lg" />
            </div>
            <h1 className="sr-only">{t('title')}</h1>
            <div className="mt-10 flex flex-col gap-2.5">
                {accountDeleted ? <Alert tone="positive" title={t('accountDeleted')} /> : null}
                {accountLeft ? <Alert tone="positive" title={t('accountLeft')} /> : null}
                <SignInMethods providers={providers} login={login} email={email} errorMessage={authErrorMessage} />
            </div>
            <LegalNote className="text-center" />
        </div>
    );
}
