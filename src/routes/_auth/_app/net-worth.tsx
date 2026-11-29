import type { ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { useMembers } from '@/features/members/api/use-members.query';
import type { MemberView, MembersList } from '@/features/members/types';
import { NetWorthPage } from '@/features/net-worth/pages/net-worth-page';
import type { NetWorthPerson } from '@/features/net-worth/types';

function NetWorthRoute(): ReactElement {
    const members: UseQueryResult<MembersList> = useMembers();
    const people: readonly NetWorthPerson[] = (members.data?.members ?? []).map((member: MemberView): NetWorthPerson => ({
        userId: member.userId,
        name: member.name
    }));
    return <NetWorthPage people={people} />;
}

export const Route = createFileRoute('/_auth/_app/net-worth')({
    component: NetWorthRoute
});
