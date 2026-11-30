import { useId, type ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import { useRole } from '@/app/providers/use-role';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Skeleton } from '@/shared/ui/skeleton';
import { useInboxSenders } from '../api/use-inbox-senders.query';
import { useRemoveInboxSender } from '../api/use-remove-inbox-sender.mutation';
import { formatDayOf } from '../lib/format-inbox-date';
import { inboxErrorMessage } from '../lib/inbox-error-message';
import type { InboxSender, InboxSenderList } from '../types';
import { InfoHint } from '@/shared/ui/info-hint';

function SenderRow({ sender, canEdit }: { readonly sender: InboxSender; readonly canEdit: boolean }): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const locale: SupportedLocale = useLocale();
    const toast: ToastApi = useToast();
    const remove: ReturnType<typeof useRemoveInboxSender> = useRemoveInboxSender();
    const run = (): void => {
        remove.mutate(sender.id, {
            onSuccess: (): void => {
                toast.show({ tone: 'positive', title: t('senders.removed') });
            },
            onError: (error: unknown): void => {
                toast.show({ tone: 'critical', title: inboxErrorMessage(t, error) });
            }
        });
    };
    return (
        <li className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <div className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm break-all text-content">{sender.email}</span>
                <span className="text-2xs text-content-muted">
                    {t('senders.acceptedAt', { date: formatDayOf(sender.acceptedAt, locale) })}
                </span>
            </div>
            {canEdit ? (
                <Button
                    variant="ghost"
                    size="sm"
                    loading={remove.isPending}
                    aria-label={t('senders.removeFor', { email: sender.email })}
                    onClick={run}
                >
                    {t('senders.remove')}
                </Button>
            ) : null}
        </li>
    );
}

function SenderList({ list, canEdit }: { readonly list: InboxSenderList; readonly canEdit: boolean }): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    if (list.senders.length === 0) {
        return <p className="text-sm text-content-muted">{t('senders.empty')}</p>;
    }
    return (
        <ul className="flex flex-col divide-y divide-border">
            {list.senders.map((sender: InboxSender): ReactElement => (
                <SenderRow key={sender.id} sender={sender} canEdit={canEdit} />
            ))}
        </ul>
    );
}

export function AcceptedSenders(): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const { canEdit } = useRole();
    const titleId: string = useId();
    const senders: UseQueryResult<InboxSenderList> = useInboxSenders();
    return (
        <Card className="flex flex-col gap-2" role="region" aria-labelledby={titleId}>
            <div className="flex items-center gap-1.5">
                <h2 id={titleId} className="text-base font-semibold text-content">
                    {t('senders.title')}
                </h2>
                <InfoHint title={t('senders.title')} text={t('senders.info')} />
            </div>
            <p className="text-sm text-content-muted">{t('senders.description')}</p>
            {senders.isError ? <Alert title={t('senders.loadError')} /> : null}
            {senders.data === undefined ? null : <SenderList list={senders.data} canEdit={canEdit} />}
            {senders.isPending ? <Skeleton className="h-10 w-full" /> : null}
        </Card>
    );
}
