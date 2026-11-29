import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { ApiError } from '@/shared/lib/api/api-error';
import type { SustainSettings } from '../types';
import { sustainKeys } from './sustain-keys';

export function useSaveSustainContribution(): UseMutationResult<SustainSettings, ApiError, number | null> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: async (monthlyContributionMinor: number | null): Promise<SustainSettings> =>
            unwrap<SustainSettings>(await apiClient.PATCH('/sustain/settings', { body: { monthlyContributionMinor } })),
        onSuccess: async (): Promise<void> => {
            await queryClient.invalidateQueries({ queryKey: sustainKeys.all });
        }
    });
}
