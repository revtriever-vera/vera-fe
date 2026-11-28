import { MESSAGE_ROLE, type ConversationChip, type ConversationMessage, type OnboardingConversation } from '../types';

interface ReviewTrail {
    readonly offered: string | null;
    readonly chosen: boolean;
}

function isReviewNow(chip: ConversationChip): boolean {
    return chip.action.type === 'REVIEW_UNCATEGORIZED' && 'now' in chip.action && chip.action.now;
}

function reviewNowLabel(message: ConversationMessage): string | null {
    return message.payload?.chips?.find(isReviewNow)?.label ?? null;
}

function follow(trail: ReviewTrail, message: ConversationMessage): ReviewTrail {
    if (message.role === MESSAGE_ROLE.person) {
        return trail.offered === null ? trail : { offered: null, chosen: message.text === trail.offered };
    }
    const offered: string | null = reviewNowLabel(message);
    return offered === null ? trail : { offered, chosen: trail.chosen };
}

export function choseReviewNow(conversation: Pick<OnboardingConversation, 'messages'>): boolean {
    return conversation.messages.reduce((trail: ReviewTrail, message: ConversationMessage): ReviewTrail => follow(trail, message), {
        offered: null,
        chosen: false
    }).chosen;
}
