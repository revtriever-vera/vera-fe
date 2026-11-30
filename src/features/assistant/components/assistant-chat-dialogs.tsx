import type { ReactElement } from 'react';
import { hasScriptMessages } from '../lib/script-messages';
import type { AssistantChat } from '../lib/use-assistant-chat';
import { AssistantModelConsent } from './assistant-model-consent';
import { DeleteConversationDialog } from './delete-conversation-dialog';

export interface AssistantChatDialogsProps {
    readonly chat: AssistantChat;
    readonly deletingId: string | null;
    readonly onStopDeleting: () => void;
}

export function AssistantChatDialogs({ chat, deletingId, onStopDeleting }: AssistantChatDialogsProps): ReactElement {
    return (
        <>
            {chat.askingConsent ? <AssistantModelConsent onSend={chat.sendToModel} onCancel={chat.declineModel} /> : null}
            {deletingId === null ? null : (
                <DeleteConversationDialog
                    conversationId={deletingId}
                    keepsSetup={hasScriptMessages(chat.messages)}
                    onClose={onStopDeleting}
                />
            )}
        </>
    );
}
