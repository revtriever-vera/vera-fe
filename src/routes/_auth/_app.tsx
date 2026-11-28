import type { ReactElement } from 'react';
import { Outlet, createFileRoute } from '@tanstack/react-router';
import { AppBillingBanner } from '@/app/layouts/app-billing-banner';
import { AppShell } from '@/app/layouts/app-shell';
import { APP_NAV_ITEMS, navItemsFor } from '@/app/layouts/app-nav';
import { useModules } from '@/app/providers/use-modules';
import { SampleDataBanner } from '@/shared/ui/sample-data-banner';
import { ResumeLink } from '@/features/onboarding/components/resume-link';

function AppLayout(): ReactElement {
    const { modules } = useModules();
    return (
        <AppShell items={navItemsFor(APP_NAV_ITEMS, modules)} topSlot={<ResumeLink />}>
            <AppBillingBanner />
            <SampleDataBanner />
            <Outlet />
        </AppShell>
    );
}

export const Route = createFileRoute('/_auth/_app')({
    component: AppLayout
});
