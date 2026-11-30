import type { ReactElement, ReactNode } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { SettingsNav } from '../components/settings-nav';
import { useSettingsContext, type SettingsContextState } from '../lib/use-settings-context';
import { SETTINGS_MODE } from '../types';
import { PageContainer } from '@/shared/ui/page-container';
import { PageHeader } from '@/shared/ui/page-header';

export function SettingsPage({ children }: { readonly children: ReactNode }): ReactElement {
    const { t }: UseTranslationResponse<'settings', undefined> = useTranslation('settings');
    const { context }: SettingsContextState = useSettingsContext();
    return (
        <PageContainer>
            <PageHeader title={t('title')} />
            <p className="text-sm text-content-muted">
                {context.mode === SETTINGS_MODE.selfHosted ? t('descriptionSelfHosted') : t('description')}
            </p>
            <div className="grid min-w-0 gap-6 min-[901px]:grid-cols-[13rem_minmax(0,1fr)] min-[901px]:items-start">
                <SettingsNav context={context} />
                <div className="flex min-w-0 flex-col gap-section">{children}</div>
            </div>
        </PageContainer>
    );
}
