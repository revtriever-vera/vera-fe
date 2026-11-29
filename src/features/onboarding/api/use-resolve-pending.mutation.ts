import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { ApiError } from '@/shared/lib/api/api-error';
import type { OnboardingState } from '../types';
import { onboardingKeys } from './onboarding-keys';

export function useResolvePending(): UseMutationResult<OnboardingState, ApiError, string> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: async (key: string): Promise<OnboardingState> =>
            unwrap(await apiClient.POST('/onboarding/pending/resolve', { body: { key } })),
        onSuccess: (state: OnboardingState): void => {
            queryClient.setQueryData(onboardingKeys.state(), state);
        }
    });
}
