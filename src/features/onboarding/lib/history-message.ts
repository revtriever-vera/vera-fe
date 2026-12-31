import {
    CONVERSATION_STATUS,
    MESSAGE_ROLE,
    type ConversationCard,
    type ConversationChip,
    type ConversationMessage,
    type ConversationModules,
    type ConversationPayload,
    type OnboardingConversation,
    type OnboardingScript
} from '../types';

export interface HistoryMessageInput {
    readonly id: string;
    readonly role: string;
    readonly text: string;
    readonly createdAt: string;
    readonly payload: Readonly<Record<string, unknown>> | null;
}

type Record_ = Readonly<Record<string, unknown>>;

function isRecord(value: unknown): value is Record_ {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isChip(value: unknown): value is ConversationChip {
    return isRecord(value) && typeof value.id === 'string' && typeof value.label === 'string' && isRecord(value.action);
}

function isCard(value: unknown): value is ConversationCard {
    return isRecord(value) && typeof value.type === 'string';
}

function roleOf(role: string): ConversationMessage['role'] {
    if (role === MESSAGE_ROLE.vera || role === MESSAGE_ROLE.system) {
        return role;
    }
    return MESSAGE_ROLE.person;
}

export function historyPayloadOf(raw: Record_ | null): ConversationPayload | undefined {
    if (raw === null) {
        return undefined;
    }
    const chips: unknown = raw.chips;
    const payload: ConversationPayload = { open: false };
    const withChips: ConversationPayload = Array.isArray(chips) ? { ...payload, chips: chips.filter(isChip) } : payload;
    return isCard(raw.card) ? { ...withChips, card: raw.card } : withChips;
}

export function historyMessageOf(input: HistoryMessageInput): ConversationMessage {
    const base: ConversationMessage = { id: input.id, role: roleOf(input.role), text: input.text, createdAt: input.createdAt };
    const payload: ConversationPayload | undefined = historyPayloadOf(input.payload);
    return payload === undefined ? base : { ...base, payload };
}

export function historyConversationOf(script: OnboardingScript | null, modules: ConversationModules): OnboardingConversation {
    return {
        conversationId: '',
        status: script?.status ?? CONVERSATION_STATUS.done,
        step: script?.step ?? 'done',
        remainingSteps: script?.remainingSteps ?? 0,
        modules,
        pending: script?.pending ?? [],
        exitScreen: null,
        messages: []
    };
}
