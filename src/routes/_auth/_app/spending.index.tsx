import type { ReactElement } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { monthSearchSchema } from '@/features/spending/schemas/spending-search.schema';
import { SummaryPage } from '@/features/spending/summary/pages/summary-page';
import { SustainKpi } from '@/features/sustain/components/sustain-kpi';

function SpendingIndexRoute(): ReactElement {
    return <SummaryPage kpiExtra={<SustainKpi />} />;
}

export const Route = createFileRoute('/_auth/_app/spending/')({
    validateSearch: monthSearchSchema,
    component: SpendingIndexRoute
});
