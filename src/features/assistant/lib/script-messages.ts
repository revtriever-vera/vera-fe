import type { MessageView } from '../types';

export function isScriptMessage(message: MessageView): boolean {
    return message.payload !== null;
}

export function visibleMessages(messages: readonly MessageView[]): readonly MessageView[] {
    return messages.filter((message: MessageView): boolean => message.role !== 'system');
}

export function hasFreeMessages(messages: readonly MessageView[]): boolean {
    return messages.some((message: MessageView): boolean => !isScriptMessage(message) && message.role !== 'system');
}

export function hasScriptMessages(messages: readonly MessageView[]): boolean {
    return messages.some(isScriptMessage);
}
