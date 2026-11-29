import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { LinkableSeries } from '../types';
import { netWorthKeys } from './net-worth-keys';

function toLinkable(series: LinkableSeries): LinkableSeries {
    return { id: series.id, name: series.name, cadence: series.cadence, typicalAmountMinor: series.typicalAmountMinor };
}

export function useLinkableSeries(): UseQueryResult<readonly LinkableSeries[]> {
    return useQuery({
        queryKey: netWorthKeys.linkableSeries(),
        queryFn: async ({ signal }): Promise<readonly LinkableSeries[]> => {
            const overview: { confirmed: LinkableSeries[]; review: LinkableSeries[] } = unwrap(
                await apiClient.GET('/spending/recurring', { signal })
            );
            return [...overview.confirmed, ...overview.review].map(toLinkable);
        }
    });
}
