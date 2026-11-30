import { createFileRoute, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { ReviewRedirect } from '@/features/portfolio/review/pages/review-redirect';
import { reviewMonthSchema } from '@/features/portfolio/review/schemas/review-month.schema';

const reviewSearchSchema = z.object({
    month: reviewMonthSchema
});

export const Route = createFileRoute('/_auth/_app/portfolio/review')({
    validateSearch: reviewSearchSchema,
    beforeLoad: ({ search }): void => {
        if (search.month !== undefined) {
            throw redirect({ to: '/learn/review/$month', params: { month: search.month }, replace: true });
        }
    },
    component: ReviewRedirect
});
