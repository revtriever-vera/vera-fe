import { useEffect, useRef, type ReactElement, type RefObject } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { MESSAGE_ROLE, type ConversationAction, type ConversationMessage, type OnboardingConversation } from '../types';
import type { CardFiles } from './cards/card-props';
import { ChatMessage } from './chat-message';

export interface ChatMessagesProps {
    readonly conversation: OnboardingConversation;
    readonly busy: boolean;
    readonly files: CardFiles;
    readonly onAction: (action: ConversationAction) => void;
}

export function visibleMessages(messages: readonly ConversationMessage[]): readonly ConversationMessage[] {
    return messages.filter((message: ConversationMessage): boolean => message.role !== MESSAGE_ROLE.system);
}

function TypingLine(): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    return <li className="text-xs text-content-subtle motion-safe:animate-pulse">{t('veraTyping')}</li>;
}

export function ChatMessages({ conversation, busy, files, onAction }: ChatMessagesProps): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const end: RefObject<HTMLLIElement | null> = useRef<HTMLLIElement | null>(null);
    const messages: readonly ConversationMessage[] = visibleMessages(conversation.messages);
    const latest: ConversationMessage['payload'] = messages.at(-1)?.payload;
    const guide: boolean = latest?.open === true && latest.card?.type === 'credentials';
    useEffect((): void => {
        if (guide && !busy) {
            const current: HTMLElement | null | undefined = end.current?.parentElement?.querySelector(
                'details[open] [aria-current="step"]'
            );
            if (current) {
                current.scrollIntoView({ block: 'start' });
                return;
            }
        }
        end.current?.scrollIntoView({ block: 'end' });
    }, [messages.length, busy, guide]);
    return (
        <ol role="log" aria-live="polite" aria-label={t('messagesLabel')} className="m-0 flex list-none flex-col gap-4 p-0">
            {messages.map((message: ConversationMessage): ReactElement => (
                <ChatMessage key={message.id} message={message} conversation={conversation} busy={busy} files={files} onAction={onAction} />
            ))}
            {busy ? <TypingLine /> : null}
            <li ref={end} aria-hidden="true" />
        </ol>
    );
}
