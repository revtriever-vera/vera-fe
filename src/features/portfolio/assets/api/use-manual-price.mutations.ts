import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import { apiClient, unwrap, unwrapEmpty } from '@/shared/lib/api/client';
import type { ApiError } from '@/shared/lib/api/api-error';
import { invalidatePortfolio } from '../../api/invalidate-portfolio';
import { portfolioKeys } from '../../api/portfolio-keys';
import type { ManualPriceView, SaveManualPriceBody } from '../../types';

export interface SaveManualPriceInput {
    readonly assetId: string;
    readonly body: SaveManualPriceBody;
}

async function refreshPrices(queryClient: QueryClient): Promise<void> {
    await Promise.all([invalidatePortfolio(queryClient), queryClient.invalidateQueries({ queryKey: portfolioKeys.manualPrices() })]);
}

export function useSaveManualPrice(): UseMutationResult<ManualPriceView, ApiError, SaveManualPriceInput> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ assetId, body }: SaveManualPriceInput): Promise<ManualPriceView> =>
            unwrap(await apiClient.PUT('/manual-prices/{assetId}', { params: { path: { assetId } }, body })),
        onSuccess: async (): Promise<void> => {
            await refreshPrices(queryClient);
        }
    });
}

export function useDeleteManualPrice(): UseMutationResult<void, ApiError, string> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: async (assetId: string): Promise<void> => {
            unwrapEmpty(await apiClient.DELETE('/manual-prices/{assetId}', { params: { path: { assetId } } }));
        },
        onSuccess: async (): Promise<void> => {
            await refreshPrices(queryClient);
        }
    });
}
