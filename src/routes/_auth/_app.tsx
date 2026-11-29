import type { ReactElement } from 'react';
import { Outlet, createFileRoute } from '@tanstack/react-router';
import { AppBillingBanner } from '@/app/layouts/app-billing-banner';
import { AppShell } from '@/app/layouts/app-shell';
import { APP_NAV_ITEMS, navItemsFor } from '@/app/layouts/app-nav';
import { useModules } from '@/app/providers/use-modules';
import { NoticeFeedStrip } from '@/features/notices/components/notice-feed-strip';
import { useInboxAvailability } from '@/features/spending/inbox/lib/use-inbox-availability';
import { useStudyMaterials } from '@/features/study/api/use-study-materials.query';
import { SampleDataBanner } from '@/shared/ui/sample-data-banner';

function AppLayout(): ReactElement {
    const { modules } = useModules();
    const studyLibrary: boolean = useStudyMaterials().isSuccess;
    const spendingInbox: boolean = useInboxAvailability(modules.spending);
    return (
        <AppShell items={navItemsFor(APP_NAV_ITEMS, modules, { studyLibrary, spendingInbox })}>
            <AppBillingBanner />
            <SampleDataBanner />
            <NoticeFeedStrip />
            <Outlet />
        </AppShell>
    );
}

export const Route = createFileRoute('/_auth/_app')({
    component: AppLayout
});
