import { Suspense, lazy, type LazyExoticComponent, type ReactElement } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useSession } from '@/app/providers/session-provider';

const LazyNewVeraHome: LazyExoticComponent<() => ReactElement> = lazy(async (): Promise<{ default: () => ReactElement }> => {
    const mod = await import('@/app/new-vera/new-vera-home-page');
    return { default: mod.NewVeraHomePage };
});

function HomeRoute(): ReactElement | null {
    const { user } = useSession();
    if (user?.newVeraEnabled !== true) {
        return null;
    }
    return (
        <Suspense fallback={<div className="min-h-dvh bg-canvas" />}>
            <LazyNewVeraHome />
        </Suspense>
    );
}

export const Route = createFileRoute('/_auth/_app/')({
    component: HomeRoute
});
