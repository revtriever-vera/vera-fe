import type { ReactElement } from 'react';
import { useModules } from '@/app/providers/use-modules';
import { useOnboardingState } from '../api/use-onboarding-state.query';
import { historyConversationOf, historyMessageOf, type HistoryMessageInput } from '../lib/history-message';
import type { OnboardingState } from '../types';
import { ChatMessage } from './chat-message';

export interface ScriptHistoryMessageProps {
    readonly message: HistoryMessageInput;
}

function ignore(): void {
    return;
}

export function ScriptHistoryMessage({ message }: ScriptHistoryMessageProps): ReactElement {
    const state: OnboardingState | undefined = useOnboardingState().data;
    const { modules } = useModules();
    return (
        <ChatMessage
            message={historyMessageOf(message)}
            conversation={historyConversationOf(state?.script ?? null, modules)}
            busy={false}
            onAction={ignore}
        />
    );
}
