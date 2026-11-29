import type { ReactElement } from 'react';
import { Outlet, createFileRoute } from '@tanstack/react-router';
import { AppBillingBanner } from '@/app/layouts/app-billing-banner';
import { AppShell } from '@/app/layouts/app-shell';
import { APP_NAV_ITEMS, navItemsFor, type NavItem } from '@/app/layouts/app-nav';
import { useAvailableNavItems } from '@/app/layouts/use-available-nav-items';
import { useModules } from '@/app/providers/use-modules';
import { SampleDataBanner } from '@/shared/ui/sample-data-banner';

function AppLayout(): ReactElement {
    const { modules } = useModules();
    const items: readonly NavItem[] = useAvailableNavItems(navItemsFor(APP_NAV_ITEMS, modules));
    return (
        <AppShell items={items}>
            <AppBillingBanner />
            <SampleDataBanner />
            <Outlet />
        </AppShell>
    );
}

export const Route = createFileRoute('/_auth/_app')({
    component: AppLayout
});
