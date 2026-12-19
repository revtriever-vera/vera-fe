import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import type { EmailLoginResponse, LoginCodeSent } from '../types';
import { authKeys } from './auth-keys';
import { completeSignIn, type CompletedSignIn } from './complete-sign-in';

export interface LoginCodeVerification {
    readonly email: string;
    readonly code: string;
}

export function useRequestLoginCode(): UseMutationResult<LoginCodeSent, Error, string> {
    const locale: SupportedLocale = useLocale();
    return useMutation({
        mutationKey: authKeys.login('email-code'),
        mutationFn: async (email: string): Promise<LoginCodeSent> =>
            unwrap<LoginCodeSent>(await apiClient.POST('/auth/email/code', { body: { email }, headers: { 'Accept-Language': locale } }))
    });
}

export function useVerifyLoginCode(
    inviteToken?: string,
    offerToken?: string
): UseMutationResult<CompletedSignIn, Error, LoginCodeVerification> {
    return useMutation({
        mutationKey: authKeys.login('email'),
        mutationFn: async ({ email, code }: LoginCodeVerification): Promise<CompletedSignIn> => {
            const response: EmailLoginResponse = unwrap<EmailLoginResponse>(
                await apiClient.POST('/auth/email/verify', {
                    body: {
                        email,
                        code,
                        ...(inviteToken === undefined ? {} : { inviteToken }),
                        ...(offerToken === undefined ? {} : { offerToken })
                    }
                })
            );
            return completeSignIn(response);
        }
    });
}
