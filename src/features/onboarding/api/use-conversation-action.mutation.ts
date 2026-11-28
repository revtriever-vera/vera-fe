import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import { track } from '@/shared/lib/analytics';
import { ApiError } from '@/shared/lib/api/api-error';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { ConversationAction, OnboardingConversation } from '../types';
import { applyConversation } from './apply-conversation';
import { onboardingKeys } from './onboarding-keys';

export const OUT_OF_STEP_CODE: string = 'onboarding.action_out_of_step';

export function isOutOfStep(error: Error): boolean {
    return error instanceof ApiError && error.problem.type === OUT_OF_STEP_CODE;
}

export function useConversationAction(): UseMutationResult<OnboardingConversation, Error, ConversationAction> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: async (action: ConversationAction): Promise<OnboardingConversation> =>
            unwrap(await apiClient.POST('/onboarding/conversation/actions', { body: action })),
        onSuccess: async (conversation: OnboardingConversation, action: ConversationAction): Promise<void> => {
            track('onboarding_action', { type: action.type });
            await applyConversation(queryClient, conversation);
        },
        onError: async (error: Error): Promise<void> => {
            if (isOutOfStep(error)) {
                await queryClient.invalidateQueries({ queryKey: onboardingKeys.conversation() });
            }
        }
    });
}
