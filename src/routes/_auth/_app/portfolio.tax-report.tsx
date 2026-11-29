import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { holderSearchSchema } from '@/features/portfolio/schemas/holder.schema';
import { reportYearSchema } from '@/features/portfolio/tax-report/schemas/report-year.schema';
import { TaxReportPage } from '@/features/portfolio/tax-report/pages/tax-report-page';

const taxReportSearchSchema = z.object({
    holder: holderSearchSchema,
    year: reportYearSchema
});

export const Route = createFileRoute('/_auth/_app/portfolio/tax-report')({
    validateSearch: taxReportSearchSchema,
    component: TaxReportPage
});
