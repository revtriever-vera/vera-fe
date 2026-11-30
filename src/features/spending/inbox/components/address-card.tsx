import { useId, useState, type ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { Mail } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import { useRole } from '@/app/providers/use-role';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { CopyField } from '@/shared/ui/copy-field';
import { Loading, Skeleton } from '@/shared/ui/skeleton';
import { Switch } from '@/shared/ui/switch';
import { useSetInboxReceiving } from '../api/use-inbox-address.mutations';
import { useInboxAddress } from '../api/use-inbox-address.query';
import { inboxErrorMessage, isReceivingUnavailable } from '../lib/inbox-error-message';
import type { InboxAddress } from '../types';
import { RoleNote } from './role-note';
import { RotateAddressDialog } from './rotate-address-dialog';
import { InfoHint } from '@/shared/ui/info-hint';

function ReceivingSwitch({ address }: { readonly address: InboxAddress }): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const toast: ToastApi = useToast();
    const hintId: string = useId();
    const receiving: ReturnType<typeof useSetInboxReceiving> = useSetInboxReceiving();
    const change = async (enabled: boolean): Promise<void> => {
        try {
            await receiving.mutateAsync(enabled);
            toast.show({ tone: 'positive', title: enabled ? t('address.receivingSaved') : t('address.receivingStopped') });
        } catch (error: unknown) {
            toast.show({ tone: 'critical', title: inboxErrorMessage(t, error) });
        }
    };
    return (
        <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-medium text-content">{t('address.receiving')}</span>
                <span id={hintId} className="text-2xs text-content-muted">
                    {address.enabled ? t('address.receivingOn') : t('address.receivingOff')}
                </span>
            </div>
            <Switch
                checked={address.enabled}
                label={t('address.receiving')}
                describedBy={hintId}
                busy={receiving.isPending}
                onCheckedChange={(next: boolean): void => {
                    void change(next);
                }}
            />
        </div>
    );
}

function AddressBody({ address }: { readonly address: InboxAddress }): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const [rotating, setRotating] = useState<boolean>(false);
    return (
        <div className="flex flex-col gap-4">
            <CopyField value={address.address} copyLabel={t('address.copy')} wrap />
            <ReceivingSwitch address={address} />
            <div>
                <Button
                    variant="secondary"
                    size="sm"
                    onClick={(): void => {
                        setRotating(true);
                    }}
                >
                    {t('address.rotate')}
                </Button>
            </div>
            {rotating ? (
                <RotateAddressDialog
                    onClose={(): void => {
                        setRotating(false);
                    }}
                />
            ) : null}
        </div>
    );
}

function AddressState({ query }: { readonly query: UseQueryResult<InboxAddress> }): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    if (query.data !== undefined) {
        return <AddressBody address={query.data} />;
    }
    if (isReceivingUnavailable(query.error)) {
        return <Alert tone="caution" title={t('address.unavailableTitle')} detail={t('address.unavailableDetail')} />;
    }
    if (query.isError) {
        const retry = (): void => {
            void query.refetch();
        };
        const action: ReactElement = (
            <Button variant="ghost" size="sm" onClick={retry}>
                {t('address.retry')}
            </Button>
        );
        return <Alert title={t('address.loadError')} action={action} />;
    }
    return (
        <Loading label={t('address.loading')}>
            <Skeleton className="h-24 w-full" />
        </Loading>
    );
}

function EditorAddress(): ReactElement {
    const query: UseQueryResult<InboxAddress> = useInboxAddress();
    return <AddressState query={query} />;
}

export function AddressCard(): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const { canEdit } = useRole();
    const titleId: string = useId();
    return (
        <Card className="flex flex-col gap-3" role="region" aria-labelledby={titleId}>
            <div className="flex items-center gap-1.5">
                <h2 id={titleId} className="flex items-center gap-2 text-base font-semibold text-content">
                    <Mail className="size-4 text-content-muted" aria-hidden="true" />
                    {t('address.title')}
                </h2>
                <InfoHint title={t('address.title')} text={t('address.info')} />
            </div>
            <p className="text-sm text-content-muted">{t('address.description')}</p>
            <p className="text-2xs text-content-muted">{t('address.modelNote')}</p>
            {canEdit ? <EditorAddress /> : <RoleNote text={t('address.viewerNote')} />}
        </Card>
    );
}
