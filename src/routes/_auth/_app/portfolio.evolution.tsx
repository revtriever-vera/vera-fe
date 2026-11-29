import type { ReactElement } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { EvolutionPage } from '@/features/portfolio/evolution/pages/evolution-page';
import { evolutionRangeSchema } from '@/features/portfolio/evolution/schemas/evolution-range.schema';

const evolutionSearchSchema = z.object({
    range: evolutionRangeSchema
});

function PortfolioEvolutionRoute(): ReactElement {
    const { range } = Route.useSearch();
    return <EvolutionPage range={range} />;
}

export const Route = createFileRoute('/_auth/_app/portfolio/evolution')({
    validateSearch: evolutionSearchSchema,
    component: PortfolioEvolutionRoute
});
