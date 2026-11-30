import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { RoleGate } from '@/app/providers/role-gate';
import { AddressCard } from '../components/address-card';
import { ForwardGuide } from '../components/forward-guide';
import { InboxItemSection } from '../components/inbox-item-list';

export function InboxPage(): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    return (
        <div className="flex max-w-3xl min-w-0 flex-col gap-section">
            <p className="text-sm text-content-muted">{t('page.intro')}</p>
            <AddressCard />
            <RoleGate min="editor">
                <ForwardGuide />
            </RoleGate>
            <InboxItemSection />
        </div>
    );
}
