import type { QueryClient } from '@tanstack/react-query';
import { CONVERSATION_STATUS, type OnboardingConversation, type OnboardingState } from '../types';
import { onboardingKeys } from './onboarding-keys';

function stateIsBehind(state: OnboardingState | undefined, conversation: OnboardingConversation): boolean {
    const script: OnboardingState['script'] | undefined = state?.script;
    if (script === undefined || script === null) {
        return true;
    }
    return script.status !== conversation.status || script.pending.length !== conversation.pending.length;
}

export async function applyConversation(queryClient: QueryClient, conversation: OnboardingConversation): Promise<void> {
    queryClient.setQueryData(onboardingKeys.conversation(), conversation);
    if (!stateIsBehind(queryClient.getQueryData<OnboardingState>(onboardingKeys.state()), conversation)) {
        return;
    }
    const refreshed: Promise<void> = queryClient.invalidateQueries({ queryKey: onboardingKeys.state() });
    if (conversation.status === CONVERSATION_STATUS.done) {
        await refreshed;
    }
}
