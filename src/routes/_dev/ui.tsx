import type { ReactElement } from 'react';
import { createFileRoute, notFound } from '@tanstack/react-router';
import { UiGalleryPage } from '@/features/dev/pages/ui-gallery-page';
import { NetWorthShowcase } from './-net-worth-showcase';
import { PortfolioShowcase } from './-portfolio-showcase';
import { SpendingShowcase } from './-spending-showcase';

function UiRoute(): ReactElement {
    return (
        <UiGalleryPage>
            <NetWorthShowcase />
            <PortfolioShowcase />
            <SpendingShowcase />
        </UiGalleryPage>
    );
}

export const Route = createFileRoute('/_dev/ui')({
    beforeLoad: (): void => {
        if (!import.meta.env.DEV) {
            throw notFound();
        }
    },
    component: UiRoute
});
