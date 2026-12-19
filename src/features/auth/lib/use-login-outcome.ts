import { useSession } from '@/app/providers/session-provider';
import { track } from '@/shared/lib/analytics';
import type { AuthProviderName } from '@/shared/lib/analytics/events';
import type { CompletedSignIn } from '../api/complete-sign-in';
import { loginErrorCode } from './login-code-error';

export interface LoginOptions {
    readonly inviteToken?: string;
    readonly offerToken?: string;
    readonly onSignedIn?: (completed: CompletedSignIn, provider: AuthProviderName) => void;
    readonly onFailed?: (failure: Error, provider: AuthProviderName) => void;
}

export interface LoginOutcome {
    readonly succeeded: (completed: CompletedSignIn, provider: AuthProviderName) => void;
    readonly failed: (failure: Error, provider: AuthProviderName) => void;
    readonly refused: (failure: Error, provider: AuthProviderName) => void;
}

export function useLoginOutcome({ onSignedIn, onFailed }: LoginOptions): LoginOutcome {
    const { signIn } = useSession();
    return {
        succeeded: (completed: CompletedSignIn, provider: AuthProviderName): void => {
            track('auth_authenticated', { provider, isNewAccount: completed.isNewAccount });
            signIn(completed.accessToken, completed.user);
            onSignedIn?.(completed, provider);
        },
        failed: (failure: Error, provider: AuthProviderName): void => {
            track('auth_failed', { provider, code: loginErrorCode(failure) });
            onFailed?.(failure, provider);
        },
        refused: (failure: Error, provider: AuthProviderName): void => {
            track('auth_failed', { provider, code: loginErrorCode(failure) });
        }
    };
}
