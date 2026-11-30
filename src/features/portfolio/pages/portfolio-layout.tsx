import type { ReactElement } from 'react';
import { Outlet } from '@tanstack/react-router';
import { PageContainer } from '@/shared/ui/page-container';

export function PortfolioLayout(): ReactElement {
    return (
        <PageContainer>
            <Outlet />
        </PageContainer>
    );
}
