import { keepPreviousData, useQuery, type UseQueryResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import { portfolioKeys } from '../../api/portfolio-keys';
import type { CatalogGroup, CatalogSearchResponse } from '../types';

const SEARCH_LIMIT: number = 30;

export interface CatalogSearchInput {
    readonly group: CatalogGroup | null;
    readonly q: string;
}

const ANY_GROUP: string = 'any';

export function useCatalogSearch({ group, q }: CatalogSearchInput): UseQueryResult<CatalogSearchResponse> {
    return useQuery({
        queryKey: portfolioKeys.catalogSearch({ group: group ?? ANY_GROUP, q }),
        queryFn: async ({ signal }): Promise<CatalogSearchResponse> =>
            unwrap(
                await apiClient.GET('/catalog/assets', {
                    params: { query: { group: group ?? undefined, q: q === '' ? undefined : q, limit: SEARCH_LIMIT } },
                    signal
                })
            ),
        placeholderData: keepPreviousData
    });
}
