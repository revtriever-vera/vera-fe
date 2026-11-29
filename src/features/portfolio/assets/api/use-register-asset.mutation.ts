import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { ApiError } from '@/shared/lib/api/api-error';
import { portfolioKeys } from '../../api/portfolio-keys';
import type { CatalogAsset, RegisterAssetBody } from '../types';

export function useRegisterAsset(): UseMutationResult<CatalogAsset, ApiError, RegisterAssetBody> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: async (body: RegisterAssetBody): Promise<CatalogAsset> => unwrap(await apiClient.POST('/catalog/assets', { body })),
        onSuccess: async (): Promise<void> => {
            await queryClient.invalidateQueries({ queryKey: portfolioKeys.catalogSearches() });
        }
    });
}
