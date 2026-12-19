import { useState, type Dispatch, type SetStateAction } from 'react';
import type { UseMutationResult } from '@tanstack/react-query';
import { track } from '@/shared/lib/analytics';
import type { CompletedSignIn } from '../api/complete-sign-in';
import { useRequestLoginCode, useVerifyLoginCode, type LoginCodeVerification } from '../api/use-email-login.mutations';
import { EMAIL_LOGIN_STEP, type EmailLoginStep, type LoginCodeSent } from '../types';
import { cooldownSeconds, loginErrorCode } from './login-code-error';
import { useCountdown, type Countdown } from './use-countdown';
import { useLoginOutcome, type LoginOptions, type LoginOutcome } from './use-login-outcome';

interface EmailLoginState {
    readonly step: EmailLoginStep;
    readonly email: string;
    readonly error: Error | null;
    readonly resent: boolean;
}

export interface EmailLogin extends EmailLoginState {
    readonly secondsLeft: number;
    readonly requesting: boolean;
    readonly verifying: boolean;
    readonly requestCode: (email: string) => void;
    readonly resend: () => void;
    readonly verify: (code: string) => void;
    readonly changeEmail: () => void;
    readonly clearError: () => void;
}

type SetState = Dispatch<SetStateAction<EmailLoginState>>;
type CodeRequest = UseMutationResult<LoginCodeSent, Error, string>;
type CodeVerification = UseMutationResult<CompletedSignIn, Error, LoginCodeVerification>;

const INITIAL_STATE: EmailLoginState = { step: EMAIL_LOGIN_STEP.email, email: '', error: null, resent: false };

function withoutError(current: EmailLoginState): EmailLoginState {
    return { ...current, error: null, resent: false };
}

function keepWithoutError(current: EmailLoginState): EmailLoginState {
    return current.error === null ? current : { ...current, error: null };
}

function codeRequester(request: CodeRequest, setState: SetState, countdown: Countdown): (email: string, isResend: boolean) => void {
    return (email: string, isResend: boolean): void => {
        setState(withoutError);
        if (!isResend) {
            track('auth_started', { provider: 'email' });
        }
        request.mutate(email, {
            onSuccess: (sent: LoginCodeSent): void => {
                countdown.start(sent.resendAfterSeconds);
                setState({ step: EMAIL_LOGIN_STEP.code, email, error: null, resent: isResend });
            },
            onError: (failure: Error): void => {
                track('auth_failed', { provider: 'email', code: loginErrorCode(failure) });
                const wait: number | null = cooldownSeconds(failure);
                if (wait === null) {
                    setState((current: EmailLoginState): EmailLoginState => ({ ...current, error: failure }));
                    return;
                }
                countdown.start(wait);
                setState({ step: EMAIL_LOGIN_STEP.code, email, error: failure, resent: false });
            }
        });
    };
}

function verifyCode(verification: CodeVerification, setState: SetState, outcome: LoginOutcome, input: LoginCodeVerification): void {
    setState(withoutError);
    verification.mutate(input, {
        onSuccess: (completed: CompletedSignIn): void => {
            outcome.succeeded(completed, 'email');
        },
        onError: (failure: Error): void => {
            setState((current: EmailLoginState): EmailLoginState => ({ ...current, error: failure }));
            outcome.failed(failure, 'email');
        }
    });
}

export function useEmailLogin(options: LoginOptions = {}): EmailLogin {
    const outcome: LoginOutcome = useLoginOutcome(options);
    const request: CodeRequest = useRequestLoginCode();
    const verification: CodeVerification = useVerifyLoginCode(options.inviteToken, options.offerToken);
    const countdown: Countdown = useCountdown();
    const [state, setState] = useState<EmailLoginState>(INITIAL_STATE);
    const send: (email: string, isResend: boolean) => void = codeRequester(request, setState, countdown);
    return {
        ...state,
        secondsLeft: countdown.secondsLeft,
        requesting: request.isPending,
        verifying: verification.isPending,
        requestCode: (email: string): void => {
            send(email, false);
        },
        resend: (): void => {
            send(state.email, true);
        },
        verify: (code: string): void => {
            verifyCode(verification, setState, outcome, { email: state.email, code });
        },
        changeEmail: (): void => {
            setState({ ...INITIAL_STATE, email: state.email });
        },
        clearError: (): void => {
            setState(keepWithoutError);
        }
    };
}
