import { useState } from 'react';
import { useRole } from '@/app/providers/use-role';
import { useOnboardingState } from '../api/use-onboarding-state.query';
import { CONVERSATION_STATUS, type ConversationPending, type OnboardingState } from '../types';

export const PENDING_DISMISS_KEY: string = 'vera.onboarding.pending-dismissed';

export interface PendingSetup {
    readonly pending: readonly ConversationPending[];
    readonly dismiss: () => void;
}

function readDismissed(): string | null {
    try {
        return window.localStorage.getItem(PENDING_DISMISS_KEY);
    } catch {
        return null;
    }
}

function writeDismissed(value: string): void {
    try {
        window.localStorage.setItem(PENDING_DISMISS_KEY, value);
    } catch {
        return;
    }
}

export function pendingSignature(pending: readonly ConversationPending[]): string {
    return pending.map((item: ConversationPending): string => item.key).join('|');
}

export function pendingAfterDone(state: OnboardingState | undefined): readonly ConversationPending[] {
    if (state?.script?.status !== CONVERSATION_STATUS.done) {
        return [];
    }
    return state.script.pending;
}

export function usePendingSetup(): PendingSetup | null {
    const state: OnboardingState | undefined = useOnboardingState().data;
    const { canEdit } = useRole();
    const [dismissed, setDismissed] = useState<string | null>(readDismissed);
    const pending: readonly ConversationPending[] = pendingAfterDone(state);
    const signature: string = pendingSignature(pending);
    if (!canEdit || pending.length === 0 || dismissed === signature) {
        return null;
    }
    return {
        pending,
        dismiss: (): void => {
            writeDismissed(signature);
            setDismissed(signature);
        }
    };
}
