import type { QueryClient } from '@tanstack/react-query';
import { CONVERSATION_STATUS, type OnboardingConversation, type OnboardingState } from '../types';
import { onboardingKeys } from './onboarding-keys';

function pendingChanged(previous: OnboardingConversation | undefined, conversation: OnboardingConversation): boolean {
    if (previous === undefined) {
        return false;
    }
    return previous.pending.length !== conversation.pending.length;
}

function stateIsBehind(
    state: OnboardingState | undefined,
    previous: OnboardingConversation | undefined,
    conversation: OnboardingConversation
): boolean {
    const script: OnboardingState['script'] | undefined = state?.script;
    if (script === undefined || script === null) {
        return true;
    }
    return script.status !== conversation.status || pendingChanged(previous, conversation);
}

export async function applyConversation(queryClient: QueryClient, conversation: OnboardingConversation): Promise<void> {
    const previous: OnboardingConversation | undefined = queryClient.getQueryData<OnboardingConversation>(onboardingKeys.conversation());
    queryClient.setQueryData(onboardingKeys.conversation(), conversation);
    if (!stateIsBehind(queryClient.getQueryData<OnboardingState>(onboardingKeys.state()), previous, conversation)) {
        return;
    }
    const refreshed: Promise<void> = queryClient.invalidateQueries({ queryKey: onboardingKeys.state() });
    if (conversation.status === CONVERSATION_STATUS.done) {
        await refreshed;
    }
}
