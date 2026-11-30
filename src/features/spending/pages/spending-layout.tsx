import type { ReactElement } from 'react';
import { Outlet, useRouterState } from '@tanstack/react-router';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { ImportStatementHost } from '../imports/components/import-statement-host';
import { PageContainer } from '@/shared/ui/page-container';
import { PageHeader } from '@/shared/ui/page-header';

const SUMMARY_ROUTE_ID: string = '/_auth/_app/spending/';

function LayoutHeader(): ReactElement | null {
    const { t }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const leaf: string = useRouterState({ select: (router): string => router.matches.at(-1)?.routeId ?? '' });
    if (leaf === SUMMARY_ROUTE_ID) {
        return null;
    }
    return <PageHeader title={t('layout.title')} />;
}

export function SpendingLayout(): ReactElement {
    return (
        <PageContainer>
            <LayoutHeader />
            <Outlet />
            <ImportStatementHost />
        </PageContainer>
    );
}
