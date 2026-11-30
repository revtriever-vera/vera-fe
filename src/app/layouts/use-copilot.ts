import type { UseQueryResult } from '@tanstack/react-query';
import { useConversation } from '@/features/assistant/api/use-conversation.query';
import type { ConversationView } from '@/features/assistant/types';

export function useCopilotAvailable(): boolean {
    const conversation: UseQueryResult<ConversationView> = useConversation(true);
    return conversation.isSuccess && conversation.data.enabled;
}
