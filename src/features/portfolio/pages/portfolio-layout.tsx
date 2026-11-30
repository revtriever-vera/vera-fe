import type { ReactElement } from 'react';
import { Outlet } from '@tanstack/react-router';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { PageContainer } from '@/shared/ui/page-container';

export function PortfolioLayout(): ReactElement {
    const { t }: UseTranslationResponse<'portfolio', undefined> = useTranslation('portfolio');
    return (
        <PageContainer>
            <h1 className="text-2xl font-extrabold">{t('layout.title')}</h1>
            <Outlet />
        </PageContainer>
    );
}
