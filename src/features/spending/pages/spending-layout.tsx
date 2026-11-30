import type { ReactElement } from 'react';
import { Outlet } from '@tanstack/react-router';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { ImportStatementHost } from '../imports/components/import-statement-host';
import { PageContainer } from '@/shared/ui/page-container';
import { PageHeader } from '@/shared/ui/page-header';

export function SpendingLayout(): ReactElement {
    const { t }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    return (
        <PageContainer>
            <PageHeader title={t('layout.title')} />
            <Outlet />
            <ImportStatementHost />
        </PageContainer>
    );
}
