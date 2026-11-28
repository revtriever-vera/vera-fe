import type { QueryClient } from '@tanstack/react-query';
import { CONVERSATION_STATUS, type OnboardingConversation } from '../types';
import { onboardingKeys } from './onboarding-keys';

export async function applyConversation(queryClient: QueryClient, conversation: OnboardingConversation): Promise<void> {
    queryClient.setQueryData(onboardingKeys.conversation(), conversation);
    if (conversation.status === CONVERSATION_STATUS.done) {
        await queryClient.invalidateQueries({ queryKey: onboardingKeys.state() });
    }
}
