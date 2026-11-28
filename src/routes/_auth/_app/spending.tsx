import type { ReactElement } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { ModuleGate } from '@/features/settings/modules/components/module-gate';
import { layoutSearchSchema } from '@/features/spending/schemas/spending-search.schema';
import { SpendingLayout } from '@/features/spending/pages/spending-layout';

function SpendingRoute(): ReactElement {
    return (
        <ModuleGate module="spending">
            <SpendingLayout />
        </ModuleGate>
    );
}

export const Route = createFileRoute('/_auth/_app/spending')({
    validateSearch: layoutSearchSchema,
    component: SpendingRoute
});
