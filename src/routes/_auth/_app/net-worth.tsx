import type { ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import type { InvestmentsComposition } from '@/shared/lib/composition/composition.types';
import { useModules } from '@/app/providers/use-modules';
import { useMembers } from '@/features/members/api/use-members.query';
import type { MemberView, MembersList } from '@/features/members/types';
import type { NetWorthEvolutionProps } from '@/features/net-worth/components/net-worth-evolution';
import { NetWorthPage } from '@/features/net-worth/pages/net-worth-page';
import type { NetWorthPerson } from '@/features/net-worth/types';
import { BaseCurrencySwitch } from '@/features/portfolio/components/base-currency-switch';
import { HolderFilter } from '@/features/portfolio/components/holder-filter';
import { PeopleProvider } from '@/features/portfolio/components/people-provider';
import { useWeeklyEvolution } from '@/features/portfolio/evolution/api/use-evolution.query';
import { EvolutionByClass } from '@/features/portfolio/evolution/components/evolution-by-class';
import { RangeSelect } from '@/features/portfolio/evolution/components/range-select';
import { rangeFromMonth } from '@/features/portfolio/evolution/lib/evolution-range';
import { evolutionRangeSchema } from '@/features/portfolio/evolution/schemas/evolution-range.schema';
import { DEFAULT_RANGE, type EvolutionRange } from '@/features/portfolio/evolution/types';
import { PortfolioTargetBlock } from '@/features/portfolio/overview/components/portfolio-target-block';
import { useInvestmentsComposition } from '@/features/portfolio/overview/components/use-investments-composition';
import { contributionAmountSchema, netWorthDialogSchema } from '@/features/portfolio/overview/schemas/card-dialog.schema';
import { holderSearchSchema } from '@/features/portfolio/schemas/holder.schema';

const netWorthSearchSchema = z.object({
    holder: holderSearchSchema,
    range: evolutionRangeSchema,
    open: netWorthDialogSchema,
    amount: contributionAmountSchema
});

function usePeople(): readonly NetWorthPerson[] {
    const members: UseQueryResult<MembersList> = useMembers();
    return (members.data?.members ?? []).map((member: MemberView): NetWorthPerson => ({
        userId: member.userId,
        name: member.name
    }));
}

function evolutionSlots(range: EvolutionRange, portfolio: boolean, weekly: boolean): NetWorthEvolutionProps {
    return {
        fromMonth: rangeFromMonth(range, new Date()),
        rangeControl: weekly ? null : <RangeSelect value={range} />,
        byClassSlot: portfolio ? <EvolutionByClass range={range} /> : null
    };
}

interface ScreenProps {
    readonly people: readonly NetWorthPerson[];
    readonly portfolio: boolean;
    readonly investments: InvestmentsComposition | null;
    readonly weekly?: boolean;
}

function Screen({ people, portfolio, investments, weekly = false }: ScreenProps): ReactElement {
    const { holder, range = DEFAULT_RANGE } = Route.useSearch();
    return (
        <NetWorthPage
            people={people}
            holder={holder}
            headerActions={
                <>
                    <HolderFilter />
                    <BaseCurrencySwitch />
                </>
            }
            portfolioSlot={portfolio ? <PortfolioTargetBlock /> : null}
            investments={investments}
            evolution={evolutionSlots(range, portfolio, weekly)}
        />
    );
}

function WithPortfolio({ people }: { readonly people: readonly NetWorthPerson[] }): ReactElement {
    const { range = DEFAULT_RANGE } = Route.useSearch();
    const investments: InvestmentsComposition = useInvestmentsComposition();
    const weekly: boolean = useWeeklyEvolution(range);
    return <Screen people={people} portfolio investments={investments} weekly={weekly} />;
}

function NetWorthRoute(): ReactElement {
    const { modules } = useModules();
    const people: readonly NetWorthPerson[] = usePeople();
    return (
        <PeopleProvider people={people}>
            {modules.portfolio ? <WithPortfolio people={people} /> : <Screen people={people} portfolio={false} investments={null} />}
        </PeopleProvider>
    );
}

export const Route = createFileRoute('/_auth/_app/net-worth')({
    validateSearch: netWorthSearchSchema,
    component: NetWorthRoute
});
