import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { ApiError } from '@/shared/lib/api/api-error';
import { invalidatePortfolio } from '../../api/invalidate-portfolio';
import type { PositionView } from '../../assets/types';
import type { BuyBody } from '../types';

export function useRecordBuy(): UseMutationResult<PositionView, ApiError, BuyBody> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: async (body: BuyBody): Promise<PositionView> => unwrap(await apiClient.POST('/positions/buys', { body })),
        onSettled: async (): Promise<void> => {
            await invalidatePortfolio(queryClient);
        }
    });
}
