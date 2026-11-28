import { useNavigate, type UseNavigateResult } from '@tanstack/react-router';
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query';
import { useRole } from '@/app/providers/use-role';
import { useConversationAction } from '../api/use-conversation-action.mutation';
import { useOnboardingConversation } from '../api/use-onboarding-conversation.query';
import { useOnboardingState } from '../api/use-onboarding-state.query';
import { CONVERSATION_STATUS, ONBOARDING_PATHS, type ConversationAction, type OnboardingConversation } from '../types';
import { usesConversation } from './use-onboarding-gate';

export interface ResumeCard {
    readonly conversation: OnboardingConversation | null;
    readonly busy: boolean;
    readonly resume: () => void;
}

export function useResumeCard(): ResumeCard {
    const state: ReturnType<typeof useOnboardingState>['data'] = useOnboardingState().data;
    const { canEdit } = useRole();
    const query: UseQueryResult<OnboardingConversation> = useOnboardingConversation(usesConversation(state, canEdit));
    const mutation: UseMutationResult<OnboardingConversation, Error, ConversationAction> = useConversationAction();
    const navigate: UseNavigateResult<string> = useNavigate();
    const shown: boolean = usesConversation(state, canEdit) && query.data !== undefined && query.data.status !== CONVERSATION_STATUS.done;
    const open = (): void => {
        void navigate({ to: ONBOARDING_PATHS.root });
    };
    return {
        conversation: shown ? (query.data ?? null) : null,
        busy: mutation.isPending,
        resume: (): void => {
            if (query.data?.status !== CONVERSATION_STATUS.paused) {
                open();
                return;
            }
            mutation.mutate({ type: 'RESUME' }, { onSettled: open });
        }
    };
}
