import { TURN_STATUS, type MessageView, type TurnDraft, type TurnView } from '../types';

export function liveDraftOf(turn: TurnView | undefined): TurnDraft | null {
    if (turn === undefined || turn.status === TURN_STATUS.failed) {
        return null;
    }
    if (turn.status === TURN_STATUS.done) {
        return { text: turn.answer?.text ?? '', tool: null };
    }
    return turn.draft ?? null;
}

export function withDraft(messages: readonly MessageView[], pendingId: string | null, draft: TurnDraft | null): readonly MessageView[] {
    if (pendingId === null || draft === null) {
        return messages;
    }
    return messages.map((message: MessageView): MessageView =>
        message.id === pendingId ? { ...message, text: draft.text, toolsUsed: draft.tool === null ? [] : [draft.tool] } : message
    );
}
