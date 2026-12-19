import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { offerErrorMessage } from '../lib/offer-error-message';
import { useEmailLogin, type EmailLogin } from '../lib/use-email-login';
import { useOfferSignInOutcome, type OfferOutcomeHandler } from '../lib/use-offer-redemption';
import { useProviderAvailability, type ProviderAvailability } from '../lib/use-provider-availability';
import { useSocialLogin, type SocialLogin } from '../lib/use-social-login';
import { EMAIL_LOGIN_STEP } from '../types';
import { SignInMethods } from './sign-in-methods';

export function OfferSignIn({ token }: { readonly token: string }): ReactElement {
    const { t }: UseTranslationResponse<'auth', undefined> = useTranslation('auth');
    const providers: ProviderAvailability = useProviderAvailability();
    const outcome: OfferOutcomeHandler = useOfferSignInOutcome();
    const login: SocialLogin = useSocialLogin({ offerToken: token, onSignedIn: outcome.onSignedIn });
    const email: EmailLogin = useEmailLogin({ offerToken: token, onSignedIn: outcome.onSignedIn });
    return (
        <div className="flex flex-col gap-2.5">
            {email.step === EMAIL_LOGIN_STEP.email ? <p className="m-0 mb-2 text-content-muted">{t('offerSignIn')}</p> : null}
            <SignInMethods providers={providers} login={login} email={email} errorMessage={offerErrorMessage} />
        </div>
    );
}
