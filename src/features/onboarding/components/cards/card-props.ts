import type { ConversationAction, ConversationCard, OnboardingConversation } from '../../types';

export interface MessageCardProps {
    readonly card: ConversationCard;
    readonly open: boolean;
    readonly busy: boolean;
    readonly conversation: OnboardingConversation;
    readonly onAction: (action: ConversationAction) => void;
}
