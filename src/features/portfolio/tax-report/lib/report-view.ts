import type { UseQueryResult } from '@tanstack/react-query';
import { ApiError } from '@/shared/lib/api/api-error';
import { outOfRangeOf } from './report-range';
import { TAX_REPORT_YEAR_OUT_OF_RANGE, type TaxReportHolder, type TaxReportResponse } from '../types';

const NOT_FOUND: number = 404;

export type ReportView =
    | { readonly kind: 'loading' }
    | { readonly kind: 'unavailable' }
    | { readonly kind: 'empty' }
    | { readonly kind: 'failure'; readonly error: Error }
    | { readonly kind: 'content'; readonly report: TaxReportResponse };

function failureView(error: Error): ReportView {
    if (error instanceof ApiError && error.status === NOT_FOUND) {
        return { kind: 'unavailable' };
    }
    if (error instanceof ApiError && error.problem.type === TAX_REPORT_YEAR_OUT_OF_RANGE) {
        return outOfRangeOf(error) === null ? { kind: 'empty' } : { kind: 'loading' };
    }
    return { kind: 'failure', error };
}

function hasContent(holder: TaxReportHolder): boolean {
    return [holder.assets.length, holder.fromStatements.length, holder.income?.groups.length ?? 0, holder.saleMonths?.length ?? 0].some(
        (count: number): boolean => count > 0
    );
}

export function reportViewOf(query: UseQueryResult<TaxReportResponse>): ReportView {
    if (query.data !== undefined) {
        return query.data.holders.some(hasContent) ? { kind: 'content', report: query.data } : { kind: 'empty' };
    }
    return query.error === null ? { kind: 'loading' } : failureView(query.error);
}
