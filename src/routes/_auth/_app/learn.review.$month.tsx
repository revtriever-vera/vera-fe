import type { ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { useMembers } from '@/features/members/api/use-members.query';
import type { MemberView, MembersList } from '@/features/members/types';
import { PeopleProvider } from '@/features/portfolio/components/people-provider';
import type { PortfolioPerson } from '@/features/portfolio/lib/holder-filter';
import { ReviewMonthPage } from '@/features/portfolio/review/pages/review-month-page';
import { ModuleGate } from '@/features/settings/modules/components/module-gate';
import { MonthlyReviewNarrative } from '@/features/summaries/components/monthly-review-narrative';

function LearnReviewContent({ month }: { readonly month: string }): ReactElement {
    const members: UseQueryResult<MembersList> = useMembers();
    const people: readonly PortfolioPerson[] = (members.data?.members ?? []).map((member: MemberView): PortfolioPerson => ({
        userId: member.userId,
        name: member.name
    }));
    return (
        <PeopleProvider people={people}>
            <ReviewMonthPage month={month} Narrative={MonthlyReviewNarrative} />
        </PeopleProvider>
    );
}

function LearnReviewRoute(): ReactElement {
    const { month }: { month: string } = Route.useParams();
    return (
        <ModuleGate module="portfolio">
            <LearnReviewContent month={month} />
        </ModuleGate>
    );
}

export const Route = createFileRoute('/_auth/_app/learn/review/$month')({
    component: LearnReviewRoute
});
