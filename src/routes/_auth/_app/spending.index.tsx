import type { ReactElement } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { monthSearchSchema } from '@/features/spending/schemas/spending-search.schema';
import { SummaryPage } from '@/features/spending/summary/pages/summary-page';
import { ModuleTurnOnButton } from '@/features/settings/modules/components/module-turn-on-button';
import { SummaryCard } from '@/features/summaries/components/summary-card';
import { useSustain } from '@/features/sustain/api/use-sustain.query';
import { SustainCard } from '@/features/sustain/components/sustain-card';

function SpendingIndexRoute(): ReactElement {
    useSustain();
    return (
        <SummaryPage
            topSlot={<SustainCard screen="spending" moduleAction={<ModuleTurnOnButton module="portfolio" />} />}
            renderSummary={(month: string): ReactElement => <SummaryCard kind="month" month={month} />}
        />
    );
}

export const Route = createFileRoute('/_auth/_app/spending/')({
    validateSearch: monthSearchSchema,
    component: SpendingIndexRoute
});
