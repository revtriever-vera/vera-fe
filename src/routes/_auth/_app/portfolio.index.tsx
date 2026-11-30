import { createFileRoute, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { holderSearchSchema } from '@/features/portfolio/schemas/holder.schema';

const overviewSearchSchema = z.object({
    holder: holderSearchSchema
});

export const Route = createFileRoute('/_auth/_app/portfolio/')({
    validateSearch: overviewSearchSchema,
    beforeLoad: ({ search }): never => {
        throw redirect({ to: '/net-worth', search: { holder: search.holder }, replace: true });
    }
});
