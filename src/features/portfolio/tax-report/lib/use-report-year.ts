import { useSearch } from '@tanstack/react-router';
import { reportYearSchema } from '../schemas/report-year.schema';
import { defaultReportYear } from './report-year';

export function useReportYear(): number {
    const chosen: number | undefined = useSearch({
        strict: false,
        select: (search: Record<string, unknown>): number | undefined => reportYearSchema.parse(search.year)
    });
    return chosen ?? defaultReportYear(new Date());
}
