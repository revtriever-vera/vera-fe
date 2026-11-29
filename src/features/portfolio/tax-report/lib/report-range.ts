import type { UseQueryResult } from '@tanstack/react-query';
import { ApiError } from '@/shared/lib/api/api-error';
import { reportYearRangeSchema } from '../schemas/report-year.schema';
import { TAX_REPORT_YEAR_OUT_OF_RANGE, type ReportYearRange, type TaxReportResponse } from '../types';

export function outOfRangeOf(error: Error | null): ReportYearRange | null {
    if (!(error instanceof ApiError) || error.problem.type !== TAX_REPORT_YEAR_OUT_OF_RANGE) {
        return null;
    }
    const parsed: ReturnType<typeof reportYearRangeSchema.safeParse> = reportYearRangeSchema.safeParse(error.problem.meta);
    return parsed.success ? parsed.data : null;
}

export function reportRangeOf(query: UseQueryResult<TaxReportResponse>): ReportYearRange | null {
    if (query.data !== undefined) {
        return { minYear: query.data.minYear, maxYear: query.data.maxYear };
    }
    return outOfRangeOf(query.error);
}
