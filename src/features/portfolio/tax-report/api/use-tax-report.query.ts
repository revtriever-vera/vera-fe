import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import { holderQuery, type HolderParam } from '../../lib/holder-filter';
import type { TaxReportResponse } from '../types';
import { taxReportKeys } from './tax-report-keys';

export function useTaxReport(year: number, holder: HolderParam): UseQueryResult<TaxReportResponse> {
    return useQuery({
        queryKey: taxReportKeys.report(year, holder),
        queryFn: async ({ signal }): Promise<TaxReportResponse> =>
            unwrap(await apiClient.GET('/tax-report', { params: { query: { year, ...holderQuery(holder) } }, signal }))
    });
}
