import { useState } from 'react';
import { useSession } from '@/app/providers/session-provider';
import { useRole } from '@/app/providers/use-role';
import { useOnboardingState } from '../api/use-onboarding-state.query';
import { CONVERSATION_STATUS, type ConversationPending, type OnboardingScript, type OnboardingState } from '../types';
import { readResolved, writeResolved } from './resolved-pending';
import { useResumeScript, type ResumeScript } from './use-resume-script';

export interface SetupResumeNotice {
    readonly remainingSteps: number;
    readonly busy: boolean;
    readonly resume: () => void;
}

export interface SetupNotices {
    readonly count: number;
    readonly resume: SetupResumeNotice | null;
    readonly pending: readonly ConversationPending[];
    readonly resolve: (key: string) => void;
    readonly restore: (key: string) => void;
}

export function visiblePending(script: OnboardingScript | null, resolved: readonly string[]): readonly ConversationPending[] {
    if (script === null || script.status === CONVERSATION_STATUS.active) {
        return [];
    }
    const hidden: ReadonlySet<string> = new Set<string>(resolved);
    return script.pending.filter((item: ConversationPending): boolean => !hidden.has(item.key));
}

function scriptOf(state: OnboardingState | undefined, canEdit: boolean): OnboardingScript | null {
    return canEdit ? (state?.script ?? null) : null;
}

interface ResolvedKeys {
    readonly resolved: readonly string[];
    readonly resolve: (key: string) => void;
    readonly restore: (key: string) => void;
}

function useResolved(companyId: string): ResolvedKeys {
    const [resolved, setResolved] = useState<readonly string[]>((): readonly string[] => readResolved(companyId));
    const save = (next: readonly string[]): void => {
        writeResolved(companyId, next);
        setResolved(next);
    };
    const without = (key: string): readonly string[] => resolved.filter((item: string): boolean => item !== key);
    return {
        resolved,
        resolve: (key: string): void => {
            save([...without(key), key]);
        },
        restore: (key: string): void => {
            save(without(key));
        }
    };
}

export function useSetupNotices(): SetupNotices {
    const { canEdit } = useRole();
    const companyId: string = useSession().user?.companyId ?? '';
    const script: OnboardingScript | null = scriptOf(useOnboardingState().data, canEdit);
    const { resolved, resolve, restore }: ResolvedKeys = useResolved(companyId);
    const resumeScript: ResumeScript = useResumeScript();
    const pending: readonly ConversationPending[] = visiblePending(script, resolved);
    const resume: SetupResumeNotice | null =
        script === null || script.status === CONVERSATION_STATUS.done
            ? null
            : {
                  remainingSteps: script.remainingSteps,
                  busy: resumeScript.busy,
                  resume: (): void => {
                      resumeScript.resume(script.status);
                  }
              };
    return { count: pending.length + (resume === null ? 0 : 1), resume, pending, resolve, restore };
}
