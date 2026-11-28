import { useCallback, useMemo, type ReactElement, type ReactNode } from 'react';
import { useQueryClient, type Query, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import { useRouterState } from '@tanstack/react-router';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { authKeys } from '@/features/auth/api/auth-keys';
import { useClearSample } from '@/features/onboarding/api/use-clear-sample.mutation';
import { useLoadSample } from '@/features/onboarding/api/use-load-sample.mutation';
import { onboardingKeys } from '@/features/onboarding/api/onboarding-keys';
import { useOnboardingCache, type OnboardingCache } from '@/features/onboarding/api/use-apply-onboarding-state';
import { useOnboardingState } from '@/features/onboarding/api/use-onboarding-state.query';
import { onboardingErrorMessage } from '@/features/onboarding/lib/onboarding-error-message';
import type { OnboardingState } from '@/features/onboarding/types';
import { useRole } from './use-role';
import type { ApiError } from '@/shared/lib/api/api-error';
import { track } from '@/shared/lib/analytics';
import { SampleDataContext, type SampleDataControls } from '@/shared/lib/sample-data/sample-data-context';
import { useToast, type ToastApi } from './toast-provider';

const PRESERVED_ONBOARDING_SEGMENTS: ReadonlySet<unknown> = new Set<unknown>([onboardingKeys.state()[1], onboardingKeys.conversation()[1]]);

function isRefreshable(query: Query): boolean {
    const [scope, segment]: readonly unknown[] = query.queryKey;
    if (scope === authKeys.all[0]) {
        return false;
    }
    return !(scope === onboardingKeys.all[0] && PRESERVED_ONBOARDING_SEGMENTS.has(segment));
}

function trackCleared(): void {
    track('sample_data_cleared');
}

function useTrackLoaded(): () => void {
    const screen: string = useRouterState({ select: (router): string => router.matches.at(-1)?.routeId ?? 'unknown' });
    return useCallback((): void => {
        track('sample_data_loaded', { source: 'empty_state', screen });
    }, [screen]);
}

export function SampleDataProvider({ children }: { readonly children: ReactNode }): ReactElement {
    const { t }: UseTranslationResponse<'common', undefined> = useTranslation();
    const { t: tOnboarding }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const toast: ToastApi = useToast();
    const queryClient: QueryClient = useQueryClient();
    const cache: OnboardingCache = useOnboardingCache();
    const state: OnboardingState | undefined = useOnboardingState().data;
    const loadMutation: UseMutationResult<OnboardingState, ApiError, void> = useLoadSample();
    const clearMutation: UseMutationResult<OnboardingState, ApiError, void> = useClearSample();
    const { canEdit } = useRole();
    const trackLoaded: () => void = useTrackLoaded();
    const isLoading: boolean = loadMutation.isPending || clearMutation.isPending;

    const value: SampleDataControls = useMemo(() => {
        async function run(action: () => Promise<OnboardingState>, successTitle: string, onDone: () => void): Promise<void> {
            if (isLoading) {
                return;
            }
            try {
                cache.apply(await action());
                await queryClient.invalidateQueries({ predicate: isRefreshable });
                toast.show({ tone: 'positive', title: successTitle });
                onDone();
            } catch (error) {
                const failure: Error = error instanceof Error ? error : new Error('unknown');
                toast.show({ tone: 'critical', title: onboardingErrorMessage(tOnboarding, failure) });
            }
        }

        return {
            available: state?.sample.available ?? false,
            active: state?.sample.active ?? false,
            canManage: canEdit,
            isLoading,
            load: async (): Promise<void> => run(async () => loadMutation.mutateAsync(), t('sampleLoaded'), trackLoaded),
            clear: async (): Promise<void> => run(async () => clearMutation.mutateAsync(), t('sampleCleared'), trackCleared)
        };
    }, [state, canEdit, trackLoaded, isLoading, cache, queryClient, toast, t, tOnboarding, loadMutation, clearMutation]);

    return <SampleDataContext value={value}>{children}</SampleDataContext>;
}
