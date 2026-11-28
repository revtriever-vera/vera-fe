import type { UseQueryResult } from '@tanstack/react-query';
import { useRole } from '@/app/providers/use-role';
import { useOnboardingConversation } from '../api/use-onboarding-conversation.query';
import { useOnboardingState } from '../api/use-onboarding-state.query';
import { CONVERSATION_STATUS, type OnboardingConversation } from '../types';
import { usesConversation } from './use-onboarding-gate';
import { useResumeScript, type ResumeScript } from './use-resume-script';

export interface ResumeCard {
    readonly conversation: OnboardingConversation | null;
    readonly busy: boolean;
    readonly resume: () => void;
}

export function useResumeCard(): ResumeCard {
    const state: ReturnType<typeof useOnboardingState>['data'] = useOnboardingState().data;
    const { canEdit } = useRole();
    const query: UseQueryResult<OnboardingConversation> = useOnboardingConversation(usesConversation(state, canEdit));
    const script: ResumeScript = useResumeScript();
    const shown: boolean = usesConversation(state, canEdit) && query.data !== undefined && query.data.status !== CONVERSATION_STATUS.done;
    return {
        conversation: shown ? (query.data ?? null) : null,
        busy: script.busy,
        resume: (): void => {
            script.resume(query.data?.status);
        }
    };
}
