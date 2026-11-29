import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import { portfolioKeys } from '../../api/portfolio-keys';
import type { ManualPricesResponse } from '../../types';

export function useManualPrices(enabled: boolean = true): UseQueryResult<ManualPricesResponse> {
    return useQuery({
        queryKey: portfolioKeys.manualPrices(),
        queryFn: async ({ signal }): Promise<ManualPricesResponse> => unwrap(await apiClient.GET('/manual-prices', { signal })),
        enabled
    });
}
