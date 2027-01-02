import { Suspense, lazy, type LazyExoticComponent, type ReactElement, type ReactNode } from 'react';
import { Outlet, createFileRoute, useRouterState } from '@tanstack/react-router';
import { AppBillingBanner } from '@/app/layouts/app-billing-banner';
import { AppShell } from '@/app/layouts/app-shell';
import { APP_NAV_AREAS, navAreasFor } from '@/app/layouts/app-nav';
import { useModules } from '@/app/providers/use-modules';
import { useSession } from '@/app/providers/session-provider';
import { NoticeFeedStrip } from '@/features/notices/components/notice-feed-strip';
import { useInboxAvailability } from '@/features/spending/inbox/lib/use-inbox-availability';
import { useStudyMaterials } from '@/features/study/api/use-study-materials.query';
import { SampleDataBanner } from '@/shared/ui/sample-data-banner';

type SubpageShellProps = { readonly children: ReactNode };

const LazyNewVeraSubpageShell: LazyExoticComponent<(props: SubpageShellProps) => ReactElement> = lazy(
    async (): Promise<{ default: (props: SubpageShellProps) => ReactElement }> => {
        const mod = await import('@/app/new-vera/new-vera-subpage-shell');
        return { default: mod.NewVeraSubpageShell };
    }
);

function LegacyAppLayout(): ReactElement {
    const { modules } = useModules();
    const studyLibrary: boolean = useStudyMaterials().isSuccess;
    const spendingInbox: boolean = useInboxAvailability(modules.spending);
    return (
        <AppShell areas={navAreasFor(APP_NAV_AREAS, modules, { studyLibrary, spendingInbox })}>
            <AppBillingBanner />
            <SampleDataBanner />
            <NoticeFeedStrip />
            <Outlet />
        </AppShell>
    );
}

function AppLayout(): ReactElement {
    const { user } = useSession();
    const pathname: string = useRouterState({ select: (state): string => state.location.pathname });
    if (user?.newVeraEnabled !== true) {
        return <LegacyAppLayout />;
    }
    if (pathname === '/') {
        return <Outlet />;
    }
    return (
        <Suspense fallback={<div className="min-h-dvh bg-canvas" />}>
            <LazyNewVeraSubpageShell>
                <Outlet />
            </LazyNewVeraSubpageShell>
        </Suspense>
    );
}

export const Route = createFileRoute('/_auth/_app')({
    component: AppLayout
});
