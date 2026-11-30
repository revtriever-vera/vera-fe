import { createFileRoute, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { holderSearchSchema } from '@/features/portfolio/schemas/holder.schema';
import { NET_WORTH_DIALOGS } from '@/features/portfolio/overview/lib/card-dialog';

const contributionSearchSchema = z.object({
    amount: z.number().optional().catch(undefined),
    holder: holderSearchSchema
});

export const Route = createFileRoute('/_auth/_app/portfolio/contribution')({
    validateSearch: contributionSearchSchema,
    beforeLoad: ({ search }): never => {
        throw redirect({
            to: '/net-worth',
            search: { holder: search.holder, open: NET_WORTH_DIALOGS.contribute, amount: search.amount },
            replace: true
        });
    }
});
