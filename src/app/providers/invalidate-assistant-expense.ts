import type { QueryClient } from '@tanstack/react-query';
import { assistantKeys } from '@/features/assistant/api/assistant-keys';
import { EXPENSE_CREATE_TOOL, type ConversationView, type MessageView } from '@/features/assistant/types';

export async function invalidateAssistantExpense(client: QueryClient, transactionId: string): Promise<void> {
    const conversation: ConversationView | undefined = client.getQueryData(assistantKeys.conversation());
    const message: MessageView | undefined = conversation?.messages.find(
        ({ action }: MessageView): boolean => action?.tool === EXPENSE_CREATE_TOOL && action.reference === transactionId
    );
    await Promise.all([
        client.invalidateQueries({ queryKey: assistantKeys.conversation() }),
        client.invalidateQueries({ queryKey: message?.action ? assistantKeys.action(message.action.id) : assistantKeys.actions() })
    ]);
}
