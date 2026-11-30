import { createFileRoute, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { EVOLUTION_ANCHOR } from '@/features/net-worth/components/net-worth-evolution';
import { evolutionRangeSchema } from '@/features/portfolio/evolution/schemas/evolution-range.schema';
import { holderSearchSchema } from '@/features/portfolio/schemas/holder.schema';

const evolutionSearchSchema = z.object({
    holder: holderSearchSchema,
    range: evolutionRangeSchema
});

export const Route = createFileRoute('/_auth/_app/portfolio/evolution')({
    validateSearch: evolutionSearchSchema,
    beforeLoad: ({ search }): never => {
        throw redirect({ to: '/net-worth', search: { holder: search.holder, range: search.range }, hash: EVOLUTION_ANCHOR, replace: true });
    }
});
