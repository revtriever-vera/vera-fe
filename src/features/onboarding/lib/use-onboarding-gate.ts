import { useRouterState } from '@tanstack/react-router';
import type { UseQueryResult } from '@tanstack/react-query';
import { useModules, type AccountModules } from '@/app/providers/use-modules';
import { useRole } from '@/app/providers/use-role';
import { useOnboardingConversation } from '../api/use-onboarding-conversation.query';
import { useOnboardingState } from '../api/use-onboarding-state.query';
import { homePathFor } from './exit-path';
import { CONVERSATION_STATUS, HOME_PATH, ONBOARDING_PATHS, type OnboardingConversation, type OnboardingState } from '../types';

export type OnboardingGate = { readonly kind: 'loading' } | { readonly kind: 'redirect'; readonly to: string } | { readonly kind: 'open' };

export interface GateInput {
    readonly pathname: string;
    readonly canEdit: boolean;
    readonly state: OnboardingState;
    readonly conversation: OnboardingConversation['status'] | 'loading' | 'unknown';
}

const OPEN: OnboardingGate = { kind: 'open' };

export function insideOnboarding(pathname: string): boolean {
    return pathname === ONBOARDING_PATHS.root || pathname.startsWith(`${ONBOARDING_PATHS.root}/`);
}

export function decideGate({ pathname, canEdit, state, conversation }: GateInput): OnboardingGate {
    if (!canEdit) {
        return insideOnboarding(pathname) ? { kind: 'redirect', to: HOME_PATH } : OPEN;
    }
    if (state.status === 'closed' || pathname !== HOME_PATH) {
        return OPEN;
    }
    if (conversation === 'loading') {
        return { kind: 'loading' };
    }
    return conversation === CONVERSATION_STATUS.active ? { kind: 'redirect', to: ONBOARDING_PATHS.root } : OPEN;
}

export function conversationStatusOf(query: UseQueryResult<OnboardingConversation>): GateInput['conversation'] {
    if (query.data !== undefined) {
        return query.data.status;
    }
    return query.isError ? 'unknown' : 'loading';
}

export function usesConversation(state: OnboardingState | undefined, canEdit: boolean): boolean {
    return canEdit && state !== undefined && state.status !== 'closed';
}

export function landAtHome(gate: OnboardingGate, pathname: string, modules: AccountModules): OnboardingGate {
    return gate.kind === 'open' && pathname === HOME_PATH ? { kind: 'redirect', to: homePathFor(modules) } : gate;
}

export function useOnboardingGate(): OnboardingGate {
    const pathname: string = useRouterState({ select: (state): string => state.location.pathname });
    const { modules } = useModules();
    return landAtHome(useGateDecision(pathname), pathname, modules);
}

function useGateDecision(pathname: string): OnboardingGate {
    const query: UseQueryResult<OnboardingState> = useOnboardingState();
    const { canEdit } = useRole();
    const conversation: UseQueryResult<OnboardingConversation> = useOnboardingConversation(usesConversation(query.data, canEdit));
    if (query.isError) {
        return OPEN;
    }
    if (query.data === undefined) {
        return { kind: 'loading' };
    }
    return decideGate({ pathname, canEdit, state: query.data, conversation: conversationStatusOf(conversation) });
}
