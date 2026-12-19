import type { ReactElement } from 'react';
import { env } from '@/shared/config/env';
import type { ProviderAvailability } from '../lib/use-provider-availability';
import type { SocialLogin } from '../lib/use-social-login';
import { FacebookSignIn } from './facebook-sign-in';
import { GoogleSignIn } from './google-sign-in';

interface SocialButtonsProps {
    readonly providers: ProviderAvailability;
    readonly login: SocialLogin;
    readonly showFacebook?: boolean;
}

export function SocialButtons({ providers, login, showFacebook = true }: SocialButtonsProps): ReactElement {
    return (
        <>
            {providers.google ? (
                <GoogleSignIn
                    clientId={env.VITE_GOOGLE_CLIENT_ID}
                    onCredential={login.loginWithGoogle}
                    onUnavailable={providers.markGoogleBlocked}
                    disabled={login.pending}
                />
            ) : null}
            {showFacebook && providers.facebook ? (
                <FacebookSignIn
                    appId={env.VITE_FACEBOOK_APP_ID}
                    onAccessToken={login.loginWithFacebook}
                    onUnavailable={providers.markFacebookBlocked}
                    disabled={login.pending}
                />
            ) : null}
        </>
    );
}
