import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { OnboardingConversation } from '../types';
import { onboardingKeys } from './onboarding-keys';

export function useOnboardingConversation(enabled: boolean = true): UseQueryResult<OnboardingConversation> {
    return useQuery({
        queryKey: onboardingKeys.conversation(),
        queryFn: async ({ signal }): Promise<OnboardingConversation> => unwrap(await apiClient.GET('/onboarding/conversation', { signal })),
        enabled,
        retry: false,
        retryOnMount: false,
        refetchOnWindowFocus: false
    });
}
