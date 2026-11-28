import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import type { OnboardingState } from '../types';
import { onboardingKeys } from './onboarding-keys';

export interface OnboardingCache {
    readonly apply: (state: OnboardingState) => void;
}

export function useOnboardingCache(): OnboardingCache {
    const queryClient: QueryClient = useQueryClient();
    return {
        apply: (state: OnboardingState): void => {
            queryClient.setQueryData(onboardingKeys.state(), state);
        }
    };
}
