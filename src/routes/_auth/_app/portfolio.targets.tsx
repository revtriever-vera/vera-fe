import { createFileRoute, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { holderSearchSchema } from '@/features/portfolio/schemas/holder.schema';

const targetsSearchSchema = z.object({
    holder: holderSearchSchema
});

export const Route = createFileRoute('/_auth/_app/portfolio/targets')({
    validateSearch: targetsSearchSchema,
    beforeLoad: ({ search }): never => {
        throw redirect({ to: '/portfolio/contribution', search: { holder: search.holder }, replace: true });
    }
});
