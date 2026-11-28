import { useNavigate, type UseNavigateResult } from '@tanstack/react-router';
import type { UseMutationResult } from '@tanstack/react-query';
import { useConversationAction } from '../api/use-conversation-action.mutation';
import { CONVERSATION_STATUS, ONBOARDING_PATHS, type ConversationAction, type OnboardingConversation } from '../types';

export interface ResumeScript {
    readonly busy: boolean;
    readonly resume: (status: OnboardingConversation['status'] | undefined) => void;
}

export function useResumeScript(): ResumeScript {
    const mutation: UseMutationResult<OnboardingConversation, Error, ConversationAction> = useConversationAction();
    const navigate: UseNavigateResult<string> = useNavigate();
    const open = (): void => {
        void navigate({ to: ONBOARDING_PATHS.root });
    };
    return {
        busy: mutation.isPending,
        resume: (status: OnboardingConversation['status'] | undefined): void => {
            if (status !== CONVERSATION_STATUS.paused) {
                open();
                return;
            }
            mutation.mutate({ type: 'RESUME' }, { onSettled: open });
        }
    };
}
