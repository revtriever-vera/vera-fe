import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { InstitutionAvatar } from '../../components/institution-avatar';
import type { ConnectionView } from '../../types';
import { CONNECTION_STATUS, type InstitutionView } from '../types';

export interface ExistingBankPromptProps {
    readonly institution: InstitutionView;
    readonly existing: ConnectionView;
    readonly reauthorizing: boolean;
    readonly onReauthorize: (connection: ConnectionView) => void;
    readonly onViewExisting: (connection: ConnectionView) => void;
    readonly onConnectAnother: () => void;
}

function PrimaryAction({
    existing,
    reauthorizing,
    onReauthorize,
    onViewExisting
}: Pick<ExistingBankPromptProps, 'existing' | 'reauthorizing' | 'onReauthorize' | 'onViewExisting'>): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    if (existing.status === CONNECTION_STATUS.awaitingAuthorization) {
        return (
            <Button
                type="button"
                onClick={(): void => {
                    onViewExisting(existing);
                }}
            >
                {t('connect.existing.viewExisting')}
            </Button>
        );
    }
    return (
        <Button
            type="button"
            loading={reauthorizing}
            onClick={(): void => {
                onReauthorize(existing);
            }}
        >
            {reauthorizing ? t('banks.reauthorizing') : t('connect.existing.renewAction')}
        </Button>
    );
}

export function ExistingBankPrompt({
    institution,
    existing,
    reauthorizing,
    onReauthorize,
    onViewExisting,
    onConnectAnother
}: ExistingBankPromptProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const isAwaiting: boolean = existing.status === CONNECTION_STATUS.awaitingAuthorization;
    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3 rounded-control border border-border bg-surface-muted px-3 py-2">
                <InstitutionAvatar name={institution.name} logoUrl={institution.logoUrl} size="md" />
                <span className="break-words text-sm font-semibold text-content">{institution.name}</span>
            </div>
            <Alert
                tone="caution"
                title={t(isAwaiting ? 'connect.existing.awaitingTitle' : 'connect.existing.renewTitle', { bank: institution.name })}
                detail={t(isAwaiting ? 'connect.existing.awaitingDetail' : 'connect.existing.renewDetail')}
            />
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                <PrimaryAction
                    existing={existing}
                    reauthorizing={reauthorizing}
                    onReauthorize={onReauthorize}
                    onViewExisting={onViewExisting}
                />
                <Button type="button" variant="secondary" disabled={reauthorizing} onClick={onConnectAnother}>
                    {t('connect.existing.connectAnother', { bank: institution.name })}
                </Button>
            </div>
        </div>
    );
}
