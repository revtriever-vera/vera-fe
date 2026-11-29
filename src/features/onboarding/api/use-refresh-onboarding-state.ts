import { useCallback } from 'react';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { onboardingKeys } from './onboarding-keys';

export function useRefreshOnboardingState(): () => void {
    const queryClient: QueryClient = useQueryClient();
    return useCallback((): void => {
        void queryClient.refetchQueries({ queryKey: onboardingKeys.state(), type: 'active' }, { cancelRefetch: false });
    }, [queryClient]);
}
