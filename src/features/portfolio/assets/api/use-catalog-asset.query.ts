import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import { portfolioKeys } from '../../api/portfolio-keys';
import type { CatalogAssetDetail } from '../types';

export function useCatalogAsset(id: string | null): UseQueryResult<CatalogAssetDetail> {
    return useQuery({
        queryKey: portfolioKeys.catalogAsset(id ?? ''),
        queryFn: async ({ signal }): Promise<CatalogAssetDetail> =>
            unwrap(await apiClient.GET('/catalog/assets/{id}', { params: { path: { id: id ?? '' } }, signal })),
        enabled: id !== null
    });
}
