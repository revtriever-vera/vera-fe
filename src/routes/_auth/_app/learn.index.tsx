import type { ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { createFileRoute, useNavigate, type UseNavigateResult } from '@tanstack/react-router';
import { z } from 'zod';
import { useModules } from '@/app/providers/use-modules';
import { useMembers } from '@/features/members/api/use-members.query';
import type { MemberView, MembersList } from '@/features/members/types';
import { HolderFilter } from '@/features/portfolio/components/holder-filter';
import { PeopleProvider } from '@/features/portfolio/components/people-provider';
import type { PortfolioPerson } from '@/features/portfolio/lib/holder-filter';
import { holderSearchSchema } from '@/features/portfolio/schemas/holder.schema';
import { LearnPage } from '@/features/study/pages/learn-page';
import { LEARN_FEED_FILTERS, LEARN_SEARCH_MAX, LEARN_SEARCH_MIN, type LearnFeedSearch } from '@/features/study/types';

const learnSearchSchema = z.object({
    q: z.string().trim().min(LEARN_SEARCH_MIN).max(LEARN_SEARCH_MAX).optional().catch(undefined),
    filter: z.enum(LEARN_FEED_FILTERS).optional().catch(undefined),
    holder: holderSearchSchema
});

function LearnRoute(): ReactElement {
    const search = Route.useSearch();
    const navigate: UseNavigateResult<string> = useNavigate();
    const { modules } = useModules();
    const members: UseQueryResult<MembersList> = useMembers();
    const people: readonly PortfolioPerson[] = (members.data?.members ?? []).map((member: MemberView): PortfolioPerson => ({
        userId: member.userId,
        name: member.name
    }));
    const change = (patch: LearnFeedSearch): void => {
        void navigate({
            to: '/learn',
            search: (previous: Record<string, unknown>): Record<string, unknown> => ({ ...previous, ...patch }),
            replace: true
        });
    };
    return (
        <PeopleProvider people={people}>
            <LearnPage search={search} onSearchChange={change} holderFilter={modules.portfolio ? <HolderFilter /> : null} />
        </PeopleProvider>
    );
}

export const Route = createFileRoute('/_auth/_app/learn/')({
    validateSearch: learnSearchSchema,
    component: LearnRoute
});
