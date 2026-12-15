import type {
    ConversationAction,
    ConversationChip,
    ConversationMessage,
    ConversationPayload,
    OnboardingConversation,
    OnboardingState
} from '@/features/onboarding/types';

export function onboardingState(overrides: Partial<OnboardingState> = {}): OnboardingState {
    return {
        status: 'welcome',
        startedAt: null,
        steps: {
            assets: { doneAt: null, skippedAt: null },
            banks: { doneAt: null, skippedAt: null }
        },
        completedAt: null,
        dismissedAt: null,
        sample: { active: false, available: false },
        script: null,
        ...overrides
    };
}

export function closedState(overrides: Partial<OnboardingState> = {}): OnboardingState {
    return onboardingState({ status: 'closed', dismissedAt: '2026-10-01T12:00:00.000Z', ...overrides });
}

export function chip(id: string, label: string, action: ConversationAction, quiet?: boolean): ConversationChip {
    const base: ConversationChip = { id, label, action: action as ConversationChip['action'] };
    return quiet === undefined ? base : { ...base, quiet };
}

export const MODULE_CHIPS: readonly ConversationChip[] = [
    chip('modules.portfolio', 'Meus investimentos', { type: 'CHOOSE_MODULES', portfolio: true, spending: false }),
    chip('modules.spending', 'Meus gastos', { type: 'CHOOSE_MODULES', portfolio: false, spending: true }),
    chip('modules.both', 'Os dois', { type: 'CHOOSE_MODULES', portfolio: true, spending: true }),
    chip('modules.explain', 'Ainda não sei', { type: 'EXPLAIN' }, true)
];

let sequence: number = 0;

export function message(
    role: ConversationMessage['role'],
    text: string,
    payload?: Omit<ConversationPayload, 'open'> & { readonly open?: boolean }
): ConversationMessage {
    sequence += 1;
    const id: string = `00000000-0000-4000-8000-${String(sequence).padStart(12, '0')}`;
    const base: ConversationMessage = { id, role, text, createdAt: '2026-11-28T12:00:00.000Z' };
    return payload === undefined ? base : { ...base, payload: { open: false, ...payload } };
}

export function welcomeMessage(): ConversationMessage {
    return message(
        'vera',
        'Oi, Maria! Eu sou a Vera. Vou montar sua conta com você em poucos minutos.\n\nPara começar: o que você quer acompanhar aqui?',
        {
            chips: [...MODULE_CHIPS],
            open: true
        }
    );
}

export function conversation(overrides: Partial<OnboardingConversation> = {}): OnboardingConversation {
    return {
        conversationId: '11111111-1111-4111-8111-111111111111',
        status: 'active',
        step: 'modules',
        remainingSteps: 1,
        modules: { portfolio: false, spending: false },
        pending: [],
        exitScreen: null,
        messages: [welcomeMessage()],
        ...overrides
    };
}
