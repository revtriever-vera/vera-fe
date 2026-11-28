import type { ConversationAction, ConversationCard, OnboardingConversation } from '../../types';

export interface CardFiles {
    readonly send: (file: File) => void;
    readonly pick: (accept: string) => void;
}

export interface MessageCardProps {
    readonly card: ConversationCard;
    readonly open: boolean;
    readonly busy: boolean;
    readonly conversation: OnboardingConversation;
    readonly files: CardFiles;
    readonly onAction: (action: ConversationAction) => void;
}
