import { useNavigate, type UseNavigateResult } from '@tanstack/react-router';
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query';
import { useConversationAction } from '../api/use-conversation-action.mutation';
import { useOnboardingConversation } from '../api/use-onboarding-conversation.query';
import { CONVERSATION_STATUS, PENDING_PATHS, type ConversationAction, type OnboardingConversation } from '../types';
import { exitPathFor } from './exit-path';
import { choseReviewNow } from './review-choice';
import { useConversationFiles, type ConversationFiles, type FileIntent } from './use-conversation-files';
import { useFilePicker, type FilePicker } from './use-file-picker';

export interface OnboardingChat {
    readonly query: UseQueryResult<OnboardingConversation>;
    readonly busy: boolean;
    readonly error: Error | null;
    readonly act: (action: ConversationAction) => void;
    readonly sendFile: (file: File) => void;
    readonly picker: FilePicker;
}

interface ActionSender {
    readonly pending: boolean;
    readonly error: Error | null;
    readonly send: (action: ConversationAction) => void;
    readonly reset: () => void;
}

export function leavesChat(before: OnboardingConversation | undefined, after: OnboardingConversation, action: ConversationAction): boolean {
    if (action.type === 'GO_DASHBOARD') {
        return true;
    }
    return after.status === CONVERSATION_STATUS.paused && before?.status !== CONVERSATION_STATUS.paused;
}

export function resendIntentOf(action: ConversationAction): FileIntent | null {
    if (action.type === 'CONSENT' && action.allow === true) {
        return { modelConsent: true };
    }
    if (action.type === 'ENABLE_MODULE' && action.fromFile === true && action.module !== undefined) {
        return { enableModule: action.module };
    }
    return null;
}

export function opensUncategorizedReview(after: OnboardingConversation, action: ConversationAction): boolean {
    return action.type === 'GO_DASHBOARD' && after.status === CONVERSATION_STATUS.done && after.modules.spending && choseReviewNow(after);
}

function useExit(): (after: OnboardingConversation, action: ConversationAction) => void {
    const navigate: UseNavigateResult<string> = useNavigate();
    return (after: OnboardingConversation, action: ConversationAction): void => {
        if (opensUncategorizedReview(after, action)) {
            void navigate({ to: PENDING_PATHS.transactions, search: { uncategorized: true } });
            return;
        }
        void navigate({ to: exitPathFor(after.modules) });
    };
}

function useActionSender(query: UseQueryResult<OnboardingConversation>, files: ConversationFiles): ActionSender {
    const mutation: UseMutationResult<OnboardingConversation, Error, ConversationAction> = useConversationAction();
    const exit: (after: OnboardingConversation, action: ConversationAction) => void = useExit();
    const send = (action: ConversationAction): void => {
        const before: OnboardingConversation | undefined = query.data;
        files.discard();
        files.reset();
        mutation.mutate(action, {
            onSuccess: (after: OnboardingConversation): void => {
                if (leavesChat(before, after, action)) {
                    exit(after, action);
                }
            }
        });
    };
    return { pending: mutation.isPending, error: mutation.error, send, reset: mutation.reset };
}

export function useOnboardingChat(): OnboardingChat {
    const query: UseQueryResult<OnboardingConversation> = useOnboardingConversation();
    const files: ConversationFiles = useConversationFiles();
    const actions: ActionSender = useActionSender(query, files);
    const busy: boolean = actions.pending || files.busy;
    const sendFile = (file: File, intent?: FileIntent): void => {
        if (!busy) {
            actions.reset();
            files.send(file, intent);
        }
    };
    const picker: FilePicker = useFilePicker(sendFile);
    const act = (action: ConversationAction): void => {
        if (busy) {
            return;
        }
        const intent: FileIntent | null = resendIntentOf(action);
        if (intent === null) {
            actions.send(action);
            return;
        }
        actions.reset();
        if (!files.resend(intent)) {
            picker.open('', intent);
        }
    };
    return { query, busy, error: actions.error ?? files.error, act, sendFile, picker };
}
