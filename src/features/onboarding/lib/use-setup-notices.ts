import { useEffect, useRef, type RefObject } from 'react';
import { useRouterState } from '@tanstack/react-router';
import type { UseMutationResult } from '@tanstack/react-query';
import { useRole } from '@/app/providers/use-role';
import type { ApiError } from '@/shared/lib/api/api-error';
import { useOnboardingState } from '../api/use-onboarding-state.query';
import { useRefreshOnboardingState } from '../api/use-refresh-onboarding-state';
import { useResolvePending } from '../api/use-resolve-pending.mutation';
import { CONVERSATION_STATUS, type OnboardingScript, type OnboardingState, type ScriptPending } from '../types';
import { clearLegacyPendingStorage } from './legacy-pending-storage';
import { useResumeScript, type ResumeScript } from './use-resume-script';

export interface SetupResumeNotice {
    readonly remainingSteps: number;
    readonly busy: boolean;
    readonly resume: () => void;
}

export interface SetupResolve {
    readonly busyKey: string | null;
    readonly failed: boolean;
    readonly resolve: (item: ScriptPending, onResolved: () => void) => void;
    readonly reset: () => void;
}

export interface SetupNotices {
    readonly count: number;
    readonly resume: SetupResumeNotice | null;
    readonly pending: readonly ScriptPending[];
    readonly resolving: SetupResolve;
    readonly refresh: () => void;
}

export function canResolveByHand(item: { readonly automatic?: boolean }): boolean {
    return item.automatic !== true;
}

export function visiblePending(script: OnboardingScript | null): readonly ScriptPending[] {
    if (script === null || script.status === CONVERSATION_STATUS.active) {
        return [];
    }
    return script.pending;
}

function scriptOf(state: OnboardingState | undefined, canEdit: boolean): OnboardingScript | null {
    return canEdit ? (state?.script ?? null) : null;
}

function useSetupResolve(): SetupResolve {
    const mutation: UseMutationResult<OnboardingState, ApiError, string> = useResolvePending();
    return {
        busyKey: mutation.isPending ? mutation.variables : null,
        failed: mutation.isError,
        resolve: (item: ScriptPending, onResolved: () => void): void => {
            if (mutation.isPending) {
                return;
            }
            mutation.mutate(item.key, { onSuccess: onResolved });
        },
        reset: mutation.reset
    };
}

function isWatching(script: OnboardingScript | null): boolean {
    return script !== null && (script.status !== CONVERSATION_STATUS.done || script.pending.length > 0);
}

function useRefreshOnNavigate(refresh: () => void, watching: boolean): void {
    const pathname: string = useRouterState({ select: (state): string => state.location.pathname });
    const lastPath: RefObject<string> = useRef<string>(pathname);
    useEffect((): void => {
        if (lastPath.current === pathname) {
            return;
        }
        lastPath.current = pathname;
        if (watching) {
            refresh();
        }
    }, [pathname, refresh, watching]);
}

function useRefreshOnReturn(refresh: () => void, watching: boolean): void {
    useRefreshOnNavigate(refresh, watching);
    useEffect((): (() => void) | undefined => {
        if (!watching) {
            return undefined;
        }
        const onVisible = (): void => {
            if (document.visibilityState === 'visible') {
                refresh();
            }
        };
        document.addEventListener('visibilitychange', onVisible);
        return (): void => {
            document.removeEventListener('visibilitychange', onVisible);
        };
    }, [refresh, watching]);
}

function resumeOf(script: OnboardingScript | null, resumeScript: ResumeScript): SetupResumeNotice | null {
    if (script === null || script.status === CONVERSATION_STATUS.done) {
        return null;
    }
    return {
        remainingSteps: script.remainingSteps,
        busy: resumeScript.busy,
        resume: (): void => {
            resumeScript.resume(script.status);
        }
    };
}

export function useSetupNotices(): SetupNotices {
    const { canEdit } = useRole();
    const script: OnboardingScript | null = scriptOf(useOnboardingState().data, canEdit);
    const refresh: () => void = useRefreshOnboardingState();
    const resolving: SetupResolve = useSetupResolve();
    const resume: SetupResumeNotice | null = resumeOf(script, useResumeScript());
    const pending: readonly ScriptPending[] = visiblePending(script);
    useEffect((): void => {
        clearLegacyPendingStorage();
    }, []);
    useRefreshOnReturn(refresh, isWatching(script));
    return { count: pending.length + (resume === null ? 0 : 1), resume, pending, resolving, refresh };
}
