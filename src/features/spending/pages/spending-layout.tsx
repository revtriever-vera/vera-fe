import type { ReactElement } from 'react';
import { Outlet, useRouterState } from '@tanstack/react-router';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { ImportStatementHost } from '../imports/components/import-statement-host';
import { PageContainer } from '@/shared/ui/page-container';
import { PageHeader } from '@/shared/ui/page-header';

const OWN_HEADER_ROUTE_IDS: ReadonlySet<string> = new Set<string>(['/_auth/_app/spending/', '/_auth/_app/spending/cuts']);

function LayoutHeader(): ReactElement | null {
    const { t }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const leaf: string = useRouterState({ select: (router): string => router.matches.at(-1)?.routeId ?? '' });
    if (OWN_HEADER_ROUTE_IDS.has(leaf)) {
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
