import { createFileRoute, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { holderSearchSchema } from '@/features/portfolio/schemas/holder.schema';

const changesSearchSchema = z.object({
    holder: holderSearchSchema
});

export const Route = createFileRoute('/_auth/_app/portfolio/changes')({
    validateSearch: changesSearchSchema,
    beforeLoad: ({ search }): never => {
        throw redirect({ to: '/learn', search: { filter: 'assets', holder: search.holder }, replace: true });
    }
});
