import type { ReactElement } from 'react';
import { Outlet } from '@tanstack/react-router';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { TabNav, type TabItem } from '@/shared/ui/tab-nav';
import type { HolderParam } from '../lib/holder-filter';
import { useHolderParam } from '../lib/use-holder-param';

export function PortfolioLayout(): ReactElement {
    const { t }: UseTranslationResponse<'portfolio', undefined> = useTranslation('portfolio');
    const holder: HolderParam = useHolderParam();
    const search: TabItem['search'] = { holder };
    const tabs: readonly TabItem[] = [
        { to: '/portfolio', label: t('layout.tabs.overview'), exact: true, search },
        { to: '/portfolio/evolution', label: t('layout.tabs.evolution') },
        { to: '/portfolio/targets', label: t('layout.tabs.targets') },
        { to: '/portfolio/contribution', label: t('layout.tabs.contribution') },
        { to: '/portfolio/goals', label: t('layout.tabs.goals'), search },
        { to: '/portfolio/assets', label: t('layout.tabs.assets'), search },
        { to: '/portfolio/agenda', label: t('layout.tabs.agenda'), search },
        { to: '/portfolio/changes', label: t('layout.tabs.changes'), search },
        { to: '/portfolio/review', label: t('layout.tabs.review'), search },
        { to: '/portfolio/tax-report', label: t('layout.tabs.taxReport'), search }
    ];
    return (
        <div className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-4 px-page-x py-page-y">
            <h1 className="text-2xl font-extrabold">{t('layout.title')}</h1>
            <TabNav label={t('layout.tabsLabel')} tabs={tabs} />
            <Outlet />
        </div>
    );
}
