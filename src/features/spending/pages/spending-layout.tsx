import type { ReactElement } from 'react';
import { Outlet } from '@tanstack/react-router';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { ImportStatementHost } from '../imports/components/import-statement-host';
import { PageContainer } from '@/shared/ui/page-container';

export function SpendingLayout(): ReactElement {
    const { t }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    return (
        <PageContainer>
            <h1 className="text-2xl font-extrabold">{t('layout.title')}</h1>
            <Outlet />
            <ImportStatementHost />
        </PageContainer>
    );
}
