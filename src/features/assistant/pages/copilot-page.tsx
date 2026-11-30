import { SquarePen } from 'lucide-react';
import { useState, type ReactElement, type RefObject } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/empty-state';
import { PageHeader } from '@/shared/ui/page-header';
import { AssistantChatDialogs } from '../components/assistant-chat-dialogs';
import { AssistantConversation, useComposerFocusOnOpen } from '../components/assistant-conversation';
import { COPILOT_PATH } from '../lib/assistant-screens';
import { hasFreeMessages } from '../lib/script-messages';
import { useAssistantChat, type AssistantChat } from '../lib/use-assistant-chat';

interface HeaderProps {
    readonly canStartOver: boolean;
    readonly onStartOver: () => void;
}

function CopilotHeader({ canStartOver, onStartOver }: HeaderProps): ReactElement {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    return (
        <div className="mx-auto flex w-full max-w-4xl justify-end px-page-x pt-2 empty:hidden">
            <PageHeader
                title={t('copilot.title')}
                actions={
                    canStartOver ? (
                        <Button variant="secondary" size="sm" onClick={onStartOver}>
                            <SquarePen className="size-4" aria-hidden="true" />
                            {t('copilot.newConversation')}
                        </Button>
                    ) : null
                }
            />
        </div>
    );
}

function CopilotUnavailable(): ReactElement {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    return (
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-page-x py-page-y">
            <PageHeader title={t('copilot.title')} />
            <EmptyState title={t('copilot.unavailableTitle')} description={t('copilot.unavailableBody')} />
        </div>
    );
}

function CopilotChat({ chat }: { readonly chat: AssistantChat }): ReactElement {
    const input: RefObject<HTMLTextAreaElement | null> = useComposerFocusOnOpen();
    const [deleting, setDeleting] = useState<boolean>(false);
    const conversationId: string | null = chat.conversation.data?.conversationId ?? null;
    return (
        <div className="flex min-h-[calc(100dvh-7rem)] flex-col">
            <CopilotHeader
                canStartOver={conversationId !== null && hasFreeMessages(chat.messages)}
                onStartOver={(): void => {
                    setDeleting(true);
                }}
            />
            <AssistantConversation chat={chat} path={COPILOT_PATH} layout="page" inputRef={input} />
            <AssistantChatDialogs
                chat={chat}
                deletingId={deleting ? conversationId : null}
                onStopDeleting={(): void => {
                    setDeleting(false);
                    input.current?.focus();
                }}
            />
        </div>
    );
}

export function CopilotPage(): ReactElement {
    const chat: AssistantChat = useAssistantChat(COPILOT_PATH);
    if (chat.conversation.data?.enabled === false) {
        return <CopilotUnavailable />;
    }
    return <CopilotChat chat={chat} />;
}
