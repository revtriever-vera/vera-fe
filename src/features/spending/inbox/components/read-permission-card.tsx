import { useId, type ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { Sparkles } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import { useRole } from '@/app/providers/use-role';
import { Alert } from '@/shared/ui/alert';
import { Card } from '@/shared/ui/card';
import { Loading, Skeleton } from '@/shared/ui/skeleton';
import { Switch } from '@/shared/ui/switch';
import { useSetReadWithModel } from '../api/use-inbox-settings.mutation';
import { useInboxSettings } from '../api/use-inbox-settings.query';
import { inboxErrorMessage } from '../lib/inbox-error-message';
import type { InboxSettings } from '../types';
import { RoleNote } from './role-note';
import { InfoHint } from '@/shared/ui/info-hint';

function PermissionSwitch({ settings, canEdit }: { readonly settings: InboxSettings; readonly canEdit: boolean }): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const toast: ToastApi = useToast();
    const descriptionId: string = useId();
    const permission: ReturnType<typeof useSetReadWithModel> = useSetReadWithModel();
    const on: boolean = settings.readAttachmentsWithModel;
    const change = async (next: boolean): Promise<void> => {
        try {
            await permission.mutateAsync(next);
            toast.show({ tone: 'positive', title: next ? t('permission.saved') : t('permission.stopped') });
        } catch (error: unknown) {
            toast.show({ tone: 'critical', title: inboxErrorMessage(t, error) });
        }
    };
    return (
        <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 flex-col gap-1">
                <span className="text-sm font-medium text-content">{t('permission.label')}</span>
                <span id={descriptionId} className="text-2xs text-content-muted">
                    {t('permission.description')} {on ? t('permission.on') : t('permission.off')}
                </span>
            </div>
            <Switch
                checked={on}
                label={t('permission.label')}
                describedBy={descriptionId}
                disabled={!canEdit}
                busy={permission.isPending}
                onCheckedChange={(next: boolean): void => {
                    void change(next);
                }}
            />
        </div>
    );
}

function PermissionState({ canEdit }: { readonly canEdit: boolean }): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const settings: UseQueryResult<InboxSettings> = useInboxSettings();
    if (settings.data !== undefined) {
        return <PermissionSwitch settings={settings.data} canEdit={canEdit} />;
    }
    if (settings.isError) {
        return <Alert title={t('permission.loadError')} />;
    }
    return (
        <Loading label={t('permission.loading')}>
            <Skeleton className="h-14 w-full" />
        </Loading>
    );
}

export function ReadPermissionCard(): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const { canEdit } = useRole();
    const titleId: string = useId();
    return (
        <Card className="flex flex-col gap-3" role="region" aria-labelledby={titleId}>
            <div className="flex items-center gap-1.5">
                <h2 id={titleId} className="flex items-center gap-2 text-base font-semibold text-content">
                    <Sparkles className="size-4 text-content-muted" aria-hidden="true" />
                    {t('permission.title')}
                </h2>
                <InfoHint title={t('permission.title')} text={t('permission.info')} />
            </div>
            <PermissionState canEdit={canEdit} />
            {canEdit ? null : <RoleNote text={t('permission.viewerNote')} />}
        </Card>
    );
}
