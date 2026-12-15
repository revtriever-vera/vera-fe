import { TURN_STATUS, type MessageView } from '../types';
import { isScriptMessage } from './script-messages';

export const MAX_FOLLOW_UPS: number = 3;

function normalized(text: string): string {
    return text.trim().toLocaleLowerCase();
}

export function unaskedSuggestions(suggestions: readonly string[], messages: readonly MessageView[]): readonly string[] {
    const asked: ReadonlySet<string> = new Set<string>(
        messages
            .filter((message: MessageView): boolean => message.role === 'person')
            .map((message: MessageView): string => normalized(message.text))
    );
    return suggestions.filter((suggestion: string): boolean => !asked.has(normalized(suggestion))).slice(0, MAX_FOLLOW_UPS);
}

export function lastAnswerDone(messages: readonly MessageView[]): boolean {
    const free: readonly MessageView[] = messages.filter(
        (message: MessageView): boolean => !isScriptMessage(message) && message.role !== 'system'
    );
    const last: MessageView | undefined = free.at(-1);
    return last?.role === 'vera' && last.status === TURN_STATUS.done;
}
