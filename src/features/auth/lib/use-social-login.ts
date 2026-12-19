import { useState } from 'react';
import type { UseMutationResult } from '@tanstack/react-query';
import { track } from '@/shared/lib/analytics';
import type { AuthProviderName } from '@/shared/lib/analytics/events';
import type { CompletedSignIn } from '../api/complete-sign-in';
import { useFacebookLogin } from '../api/use-facebook-login.mutation';
import { useGoogleLogin } from '../api/use-google-login.mutation';
import { useLoginOutcome, type LoginOptions, type LoginOutcome } from './use-login-outcome';

export interface SocialLogin {
    readonly error: Error | null;
    readonly pending: boolean;
    readonly loginWithGoogle: (idToken: string) => void;
    readonly loginWithFacebook: (accessToken: string) => void;
}

export function useSocialLogin(options: LoginOptions = {}): SocialLogin {
    const outcome: LoginOutcome = useLoginOutcome(options);
    const google: UseMutationResult<CompletedSignIn, Error, string> = useGoogleLogin(options.inviteToken, options.offerToken);
    const facebook: UseMutationResult<CompletedSignIn, Error, string> = useFacebookLogin(options.inviteToken, options.offerToken);
    const [error, setError] = useState<Error | null>(null);
    const callbacksFor = (
        provider: AuthProviderName
    ): { onSuccess: (completed: CompletedSignIn) => void; onError: (failure: Error) => void } => ({
        onSuccess: (completed: CompletedSignIn): void => {
            outcome.succeeded(completed, provider);
        },
        onError: (failure: Error): void => {
            setError(failure);
            outcome.failed(failure, provider);
        }
    });
    return {
        error,
        pending: google.isPending || facebook.isPending,
        loginWithGoogle: (idToken: string): void => {
            setError(null);
            track('auth_started', { provider: 'google' });
            google.mutate(idToken, callbacksFor('google'));
        },
        loginWithFacebook: (accessToken: string): void => {
            setError(null);
            track('auth_started', { provider: 'facebook' });
            facebook.mutate(accessToken, callbacksFor('facebook'));
        }
    };
}
