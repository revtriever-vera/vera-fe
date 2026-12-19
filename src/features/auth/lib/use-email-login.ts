import { useRef, type Dispatch, type RefObject, type SetStateAction, useState } from 'react';
import type { UseMutationResult } from '@tanstack/react-query';
import { track } from '@/shared/lib/analytics';
import type { CompletedSignIn } from '../api/complete-sign-in';
import { useRequestLoginCode, useVerifyLoginCode, type LoginCodeVerification } from '../api/use-email-login.mutations';
import { EMAIL_LOGIN_STEP, type EmailLoginStep, type LoginCodeSent } from '../types';
import { cooldownSeconds, isLoginCodeError, loginErrorCode } from './login-code-error';
import { useCountdown, type Countdown } from './use-countdown';
import { useLoginOutcome, type LoginOptions, type LoginOutcome } from './use-login-outcome';

interface EmailLoginState {
    readonly step: EmailLoginStep;
    readonly email: string;
    readonly error: Error | null;
    readonly resent: boolean;
    readonly codesSent: number;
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
type Generation = RefObject<number>;

const INITIAL_STATE: EmailLoginState = { step: EMAIL_LOGIN_STEP.email, email: '', error: null, resent: false, codesSent: 0 };

function withoutError(current: EmailLoginState): EmailLoginState {
    return { ...current, error: null, resent: false };
}

function keepWithoutError(current: EmailLoginState): EmailLoginState {
    return current.error === null ? current : { ...current, error: null };
}

function stillCurrent(generation: Generation): () => boolean {
    const ticket: number = generation.current;
    return (): boolean => generation.current === ticket;
}

function codeSent(email: string, isResend: boolean): (current: EmailLoginState) => EmailLoginState {
    return (current: EmailLoginState): EmailLoginState => ({
        step: EMAIL_LOGIN_STEP.code,
        email,
        error: null,
        resent: isResend,
        codesSent: current.codesSent + 1
    });
}

function codeOnHold(email: string, failure: Error): (current: EmailLoginState) => EmailLoginState {
    return (current: EmailLoginState): EmailLoginState => ({
        ...current,
        step: EMAIL_LOGIN_STEP.code,
        email,
        error: failure,
        resent: false
    });
}

interface RequestContext {
    readonly request: CodeRequest;
    readonly setState: SetState;
    readonly countdown: Countdown;
    readonly generation: Generation;
}

function sendCode({ request, setState, countdown, generation }: RequestContext, email: string, isResend: boolean): void {
    setState(withoutError);
    if (!isResend) {
        track('auth_started', { provider: 'email' });
    }
    const isCurrent: () => boolean = stillCurrent(generation);
    request.mutate(email, {
        onSuccess: (sent: LoginCodeSent): void => {
            if (!isCurrent()) {
                return;
            }
            countdown.start(sent.resendAfterSeconds);
            setState(codeSent(email, isResend));
        },
        onError: (failure: Error): void => {
            track('auth_failed', { provider: 'email', code: loginErrorCode(failure) });
            if (!isCurrent()) {
                return;
            }
            const wait: number | null = cooldownSeconds(failure);
            if (wait === null) {
                setState((current: EmailLoginState): EmailLoginState => ({ ...current, error: failure }));
                return;
            }
            countdown.start(wait);
            setState(codeOnHold(email, failure));
        }
    });
}

interface VerifyContext {
    readonly verification: CodeVerification;
    readonly setState: SetState;
    readonly outcome: LoginOutcome;
    readonly generation: Generation;
}

function verifyCode({ verification, setState, outcome, generation }: VerifyContext, input: LoginCodeVerification): void {
    setState(withoutError);
    const isCurrent: () => boolean = stillCurrent(generation);
    verification.mutate(input, {
        onSuccess: (completed: CompletedSignIn): void => {
            outcome.succeeded(completed, 'email');
        },
        onError: (failure: Error): void => {
            if (isCurrent()) {
                setState((current: EmailLoginState): EmailLoginState => ({ ...current, error: failure }));
            }
            if (isLoginCodeError(failure)) {
                outcome.refused(failure, 'email');
                return;
            }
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
    const generation: Generation = useRef<number>(0);
    return {
        ...state,
        secondsLeft: countdown.secondsLeft,
        requesting: request.isPending,
        verifying: verification.isPending,
        requestCode: (email: string): void => {
            sendCode({ request, setState, countdown, generation }, email, false);
        },
        resend: (): void => {
            sendCode({ request, setState, countdown, generation }, state.email, true);
        },
        verify: (code: string): void => {
            verifyCode({ verification, setState, outcome, generation }, { email: state.email, code });
        },
        changeEmail: (): void => {
            generation.current += 1;
            setState({ ...INITIAL_STATE, email: state.email });
        },
        clearError: (): void => {
            setState(keepWithoutError);
        }
    };
}
