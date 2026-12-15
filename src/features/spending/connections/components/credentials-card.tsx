import { useId, useLayoutEffect, useState, type ReactElement } from 'react';
import { Landmark } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import { Card } from '@/shared/ui/card';
import type { CredentialsView } from '../../types';
import { ConfiguredCredentials, type ConfiguredAction } from './configured-credentials';
import { PluggyCredentialsForm } from './pluggy-credentials-form';
import { PluggyConnectButton } from './pluggy-connect-button';
import { TrustNotes } from './trust-notes';
import { RemoveCredentialsDialog } from './remove-credentials-dialog';
import { InfoHint } from '@/shared/ui/info-hint';

export type EditMode = Exclude<ConfiguredAction, 'remove'>;

export interface CredentialsCardProps {
    readonly credentials: CredentialsView;
    readonly hasBanks: boolean;
    readonly onStart: () => void;
    readonly editing: EditMode | null;
    readonly onEditingChange: (mode: EditMode | null) => void;
}

function EditSection({ credentials, editing, hasBanks, onStart, onEditingChange }: CredentialsCardProps): ReactElement | null {
    const toast: ToastApi = useToast();
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const connectId: string = useId();
    const [saved, setSaved] = useState<boolean>(false);
    useLayoutEffect((): void => {
        if (saved && credentials.configured) {
            document.getElementById(connectId)?.scrollIntoView({ block: 'center', behavior: 'instant' });
        }
    }, [connectId, saved, credentials.configured]);
    const connected = (): void => {
        setSaved(false);
        toast.show({ tone: 'positive', title: t('banks.toasts.connected') });
        onEditingChange(null);
    };
    const close = (): void => {
        onEditingChange(null);
    };
    const savedFirstCredentials = (): void => {
        setSaved(true);
        close();
    };
    if (!credentials.configured) {
        return <PluggyCredentialsForm mode="full" disabled={false} onStart={onStart} onSaved={savedFirstCredentials} />;
    }
    if (editing === 'rotate') {
        return <PluggyCredentialsForm mode="rotate" disabled={false} onSaved={close} onCancel={close} />;
    }
    if (editing === 'connect' || !hasBanks) {
        return <PluggyConnectButton id={connectId} disabled={false} onConnected={connected} />;
    }
    return null;
}

export function CredentialsCard(props: CredentialsCardProps): ReactElement {
    const { credentials, editing, onEditingChange } = props;
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const titleId: string = useId();
    const [removing, setRemoving] = useState<boolean>(false);
    const closeDialog = (): void => {
        setRemoving(false);
    };
    const onAction = (action: ConfiguredAction): void => {
        if (action === 'remove') {
            setRemoving(true);
            return;
        }
        onEditingChange(action);
    };
    return (
        <Card className="flex flex-col gap-4" role="region" aria-labelledby={titleId}>
            <div className="flex items-center gap-1.5">
                <h2 id={titleId} className="flex items-center gap-2 text-base font-semibold text-content">
                    <Landmark className="size-4 text-accent-strong" aria-hidden="true" />
                    {t('credentials.title')}
                </h2>
                <InfoHint title={t('credentials.title')} text={t('credentials.info')} />
            </div>
            {credentials.configured ? (
                <ConfiguredCredentials
                    credentials={credentials}
                    disabled={editing === 'rotate'}
                    onAction={onAction}
                    showAdd={props.hasBanks && editing !== 'connect'}
                />
            ) : null}
            <EditSection {...props} />
            <TrustNotes />
            {removing ? <RemoveCredentialsDialog onClose={closeDialog} /> : null}
        </Card>
    );
}
