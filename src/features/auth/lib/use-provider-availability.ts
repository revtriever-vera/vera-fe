import { useCallback, useState } from 'react';
import { env } from '@/shared/config/env';

export interface ProviderAvailability {
    readonly google: boolean;
    readonly facebook: boolean;
    readonly googleFailed: boolean;
    readonly facebookFailed: boolean;
    readonly markGoogleBlocked: () => void;
    readonly markFacebookBlocked: () => void;
}

export function useProviderAvailability(): ProviderAvailability {
    const [googleBlocked, setGoogleBlocked] = useState<boolean>(false);
    const [facebookBlocked, setFacebookBlocked] = useState<boolean>(false);
    const markGoogleBlocked: () => void = useCallback((): void => {
        setGoogleBlocked(true);
    }, []);
    const markFacebookBlocked: () => void = useCallback((): void => {
        setFacebookBlocked(true);
    }, []);
    const googleConfigured: boolean = env.VITE_GOOGLE_CLIENT_ID !== '';
    const facebookConfigured: boolean = env.VITE_FACEBOOK_APP_ID !== '';
    return {
        google: googleConfigured && !googleBlocked,
        facebook: facebookConfigured && !facebookBlocked,
        googleFailed: googleConfigured && googleBlocked,
        facebookFailed: facebookConfigured && facebookBlocked,
        markGoogleBlocked,
        markFacebookBlocked
    };
}
