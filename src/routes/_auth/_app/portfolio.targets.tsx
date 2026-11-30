import { createFileRoute, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { holderSearchSchema } from '@/features/portfolio/schemas/holder.schema';
import { NET_WORTH_DIALOGS } from '@/features/portfolio/overview/lib/card-dialog';

const targetsSearchSchema = z.object({
    holder: holderSearchSchema
});

export const Route = createFileRoute('/_auth/_app/portfolio/targets')({
    validateSearch: targetsSearchSchema,
    beforeLoad: ({ search }): never => {
        throw redirect({ to: '/net-worth', search: { holder: search.holder, open: NET_WORTH_DIALOGS.targets }, replace: true });
    }
});
