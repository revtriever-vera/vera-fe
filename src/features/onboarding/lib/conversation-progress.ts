import {
    CLOSING_STEPS,
    CONVERSATION_STATUS,
    MODULES_PENDING_KEY,
    PORTFOLIO_STEPS,
    SEGMENT_STATE,
    SPENDING_STEPS,
    WELCOME_STEPS,
    type ConversationPending,
    type OnboardingConversation,
    type ProgressSegment,
    type SegmentState
} from '../types';

export interface ProgressItem {
    readonly segment: ProgressSegment;
    readonly state: SegmentState;
}

type ProgressInput = Pick<OnboardingConversation, 'status' | 'step' | 'modules' | 'pending'>;

export function hasChosenModules(conversation: ProgressInput): boolean {
    if (WELCOME_STEPS.includes(conversation.step)) {
        return false;
    }
    return !conversation.pending.some((item: ConversationPending): boolean => item.key === MODULES_PENDING_KEY);
}

function moduleState(on: boolean, finished: boolean, current: boolean): SegmentState {
    if (!on) {
        return SEGMENT_STATE.off;
    }
    if (finished) {
        return SEGMENT_STATE.done;
    }
    return current ? SEGMENT_STATE.current : SEGMENT_STATE.ahead;
}

function finalState(done: boolean, closing: boolean): SegmentState {
    if (done) {
        return SEGMENT_STATE.done;
    }
    return closing ? SEGMENT_STATE.current : SEGMENT_STATE.ahead;
}

export function conversationProgress(conversation: ProgressInput): readonly ProgressItem[] {
    const chosen: boolean = hasChosenModules(conversation);
    const done: boolean = conversation.status === CONVERSATION_STATUS.done;
    const closing: boolean = !done && CLOSING_STEPS.includes(conversation.step);
    const inSpending: boolean = SPENDING_STEPS.includes(conversation.step);
    const inPortfolio: boolean = PORTFOLIO_STEPS.includes(conversation.step);
    const portfolio: SegmentState = chosen
        ? moduleState(conversation.modules.portfolio, done || closing || inSpending, inPortfolio)
        : SEGMENT_STATE.ahead;
    const spending: SegmentState = chosen ? moduleState(conversation.modules.spending, done || closing, inSpending) : SEGMENT_STATE.ahead;
    return [
        { segment: 'modules', state: chosen ? SEGMENT_STATE.done : SEGMENT_STATE.current },
        { segment: 'portfolio', state: portfolio },
        { segment: 'spending', state: spending },
        { segment: 'done', state: finalState(done, closing) }
    ];
}
