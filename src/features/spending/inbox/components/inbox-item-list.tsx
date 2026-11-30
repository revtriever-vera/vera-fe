import { useId, type ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { Inbox } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/empty-state';
import { Loading, Skeleton } from '@/shared/ui/skeleton';
import { useInboxItems } from '../api/use-inbox-items.query';
import type { InboxItem, InboxItemList as InboxItemListData } from '../types';
import { InboxItemCard } from './inbox-item-card';
import { RoleNote } from './role-note';
import { InfoHint } from '@/shared/ui/info-hint';

function ListFailure({ onRetry }: { readonly onRetry: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const action: ReactElement = (
        <Button variant="ghost" size="sm" onClick={onRetry}>
            {t('list.retry')}
        </Button>
    );
    return <Alert title={t('list.loadError')} action={action} />;
}

function ListContent({ list, canEdit }: { readonly list: InboxItemListData; readonly canEdit: boolean }): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    if (list.items.length === 0) {
        return <EmptyState icon={<Inbox className="size-5" />} title={t('list.emptyTitle')} description={t('list.emptyDescription')} />;
    }
    return (
        <ul aria-label={t('list.label')} className="flex flex-col gap-3">
            {list.items.map((item: InboxItem): ReactElement => (
                <InboxItemCard key={item.id} item={item} canEdit={canEdit} />
            ))}
        </ul>
    );
}

function ListState({ canEdit }: { readonly canEdit: boolean }): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const items: UseQueryResult<InboxItemListData> = useInboxItems();
    if (items.data !== undefined) {
        return <ListContent list={items.data} canEdit={canEdit} />;
    }
    if (items.isError) {
        return (
            <ListFailure
                onRetry={(): void => {
                    void items.refetch();
                }}
            />
        );
    }
    return (
        <Loading label={t('list.loading')} className="flex flex-col gap-3">
            <Skeleton className="h-36 w-full" />
            <Skeleton className="h-36 w-full" />
        </Loading>
    );
}

export function InboxItemSection(): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const { canEdit } = useRole();
    const titleId: string = useId();
    return (
        <section aria-labelledby={titleId} className="flex flex-col gap-3">
            <div className="flex items-center gap-1.5">
                <h2 id={titleId} className="text-base font-semibold text-content">
                    {t('list.title')}
                </h2>
                <InfoHint title={t('list.title')} text={t('list.info')} />
            </div>
            {canEdit ? null : <RoleNote text={t('list.viewerNote')} />}
            <ListState canEdit={canEdit} />
        </section>
    );
}
