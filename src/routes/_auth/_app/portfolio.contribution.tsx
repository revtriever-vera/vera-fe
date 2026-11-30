import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { holderSearchSchema } from '@/features/portfolio/schemas/holder.schema';
import { ContributionPage } from '@/features/portfolio/contribution/pages/contribution-page';

const contributionSearchSchema = z.object({
    amount: z.number().optional().catch(undefined),
    holder: holderSearchSchema
});

export const Route = createFileRoute('/_auth/_app/portfolio/contribution')({
    validateSearch: contributionSearchSchema,
    component: ContributionPage
});
