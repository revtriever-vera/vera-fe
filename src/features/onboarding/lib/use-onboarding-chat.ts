import { useNavigate, type UseNavigateResult } from '@tanstack/react-router';
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query';
import { useConversationAction } from '../api/use-conversation-action.mutation';
import { useOnboardingConversation } from '../api/use-onboarding-conversation.query';
import { CONVERSATION_STATUS, type ConversationAction, type OnboardingConversation } from '../types';
import { exitPathFor } from './exit-path';

export interface OnboardingChat {
    readonly query: UseQueryResult<OnboardingConversation>;
    readonly busy: boolean;
    readonly error: Error | null;
    readonly act: (action: ConversationAction) => void;
}

export function leavesChat(before: OnboardingConversation | undefined, after: OnboardingConversation, action: ConversationAction): boolean {
    if (action.type === 'GO_DASHBOARD') {
        return true;
    }
    return after.status === CONVERSATION_STATUS.paused && before?.status !== CONVERSATION_STATUS.paused;
}

export function useOnboardingChat(): OnboardingChat {
    const query: UseQueryResult<OnboardingConversation> = useOnboardingConversation();
    const mutation: UseMutationResult<OnboardingConversation, Error, ConversationAction> = useConversationAction();
    const navigate: UseNavigateResult<string> = useNavigate();
    const act = (action: ConversationAction): void => {
        if (mutation.isPending) {
            return;
        }
        const before: OnboardingConversation | undefined = query.data;
        mutation.mutate(action, {
            onSuccess: (after: OnboardingConversation): void => {
                if (leavesChat(before, after, action)) {
                    void navigate({ to: exitPathFor(after.modules) });
                }
            }
        });
    };
    return { query, busy: mutation.isPending, error: mutation.error, act };
}
