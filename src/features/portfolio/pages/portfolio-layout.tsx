import type { ReactElement } from 'react';
import { Outlet } from '@tanstack/react-router';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { PageContainer } from '@/shared/ui/page-container';
import { PageHeader } from '@/shared/ui/page-header';

export function PortfolioLayout(): ReactElement {
    const { t }: UseTranslationResponse<'portfolio', undefined> = useTranslation('portfolio');
    return (
        <PageContainer>
            <PageHeader title={t('layout.title')} />
            <Outlet />
        </PageContainer>
    );
}
