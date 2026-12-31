import { useId, useState, type ReactElement } from 'react';
import { Landmark, RefreshCw } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/empty-state';
import { InfoHint } from '@/shared/ui/info-hint';
import type { ConnectionView } from '../../types';
import { canSyncStatus } from '../lib/connection-help';
import { useConnectionSync, type ConnectionSync } from '../lib/use-connection-sync';
import { ConnectionRow } from './connection-row';
import { RemoveConnectionDialog } from './remove-connection-dialog';

export interface ConnectionListProps {
    readonly connections: readonly ConnectionView[];
    readonly now: Date;
    readonly stalled: boolean;
    readonly highlightedId: string | null;
    readonly reauthorizingId: string | null;
    readonly checkingId: string | null;
    readonly onSyncRequested: () => void;
    readonly onConnect: () => void;
    readonly onReauthorize: (connection: ConnectionView) => void;
    readonly onCheck: (id: string) => void;
}

interface ListHeaderProps {
    readonly sync: ConnectionSync;
    readonly hasConnections: boolean;
    readonly hasSyncable: boolean;
    readonly allSyncing: boolean;
    readonly titleId: string;
    readonly onConnect: () => void;
}

function ListHeader({ sync, hasConnections, hasSyncable, allSyncing, titleId, onConnect }: ListHeaderProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const { canEdit } = useRole();
    return (
        <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1">
                <div className="flex items-center gap-1.5">
                    <h2 id={titleId} className="text-base font-semibold text-content">
                        {t('banks.title')}
                    </h2>
                    <InfoHint title={t('banks.title')} text={t('banks.info')} />
                </div>
                <p className="text-sm text-content-muted">{t('banks.intro')}</p>
            </div>
            {canEdit && hasConnections ? (
                <div className="flex flex-wrap gap-2">
                    {hasSyncable ? (
                        <Button variant="secondary" size="sm" loading={sync.allPending} disabled={allSyncing} onClick={sync.syncAll}>
                            <RefreshCw className="size-3.5" aria-hidden="true" />
                            {t('banks.syncAll')}
                        </Button>
                    ) : null}
                    <Button size="sm" onClick={onConnect}>
                        <Landmark className="size-3.5" aria-hidden="true" />
                        {t('banks.connect')}
                    </Button>
                </div>
            ) : null}
        </div>
    );
}

interface ListBodyProps {
    readonly list: ConnectionListProps;
    readonly sync: ConnectionSync;
    readonly onRemove: (connection: ConnectionView) => void;
}

function EmptyConnections({ onConnect }: { readonly onConnect: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const { canEdit } = useRole();
    return (
        <EmptyState
            title={t('banks.empty')}
            description={canEdit ? t('banks.emptyHint') : t('banks.emptyViewerHint')}
            action={
                canEdit ? (
                    <Button onClick={onConnect}>
                        <Landmark className="size-4" aria-hidden="true" />
                        {t('banks.connect')}
                    </Button>
                ) : undefined
            }
        />
    );
}

function ListBody({ list, sync, onRemove }: ListBodyProps): ReactElement {
    if (list.connections.length === 0) {
        return <EmptyConnections onConnect={list.onConnect} />;
    }
    return (
        <ul className="flex flex-col gap-3">
            {list.connections.map((connection: ConnectionView): ReactElement => (
                <ConnectionRow
                    key={connection.id}
                    connection={connection}
                    now={list.now}
                    highlighted={list.highlightedId === connection.id}
                    syncPending={sync.onePending}
                    reauthorizing={list.reauthorizingId === connection.id}
                    checking={list.checkingId === connection.id}
                    onSync={sync.syncOne}
                    onRemove={onRemove}
                    onReauthorize={list.onReauthorize}
                    onCheck={list.onCheck}
                    onConnectAgain={list.onConnect}
                />
            ))}
        </ul>
    );
}

export function ConnectionList(props: ConnectionListProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const titleId: string = useId();
    const sync: ConnectionSync = useConnectionSync(props.onSyncRequested);
    const [removing, setRemoving] = useState<ConnectionView | null>(null);
    const syncable: readonly ConnectionView[] = props.connections.filter((connection: ConnectionView): boolean =>
        canSyncStatus(connection.status)
    );
    const allSyncing: boolean = syncable.length > 0 && syncable.every((connection: ConnectionView): boolean => connection.syncing);
    return (
        <Card className="flex flex-col gap-3" role="region" aria-labelledby={titleId}>
            <ListHeader
                sync={sync}
                hasConnections={props.connections.length > 0}
                hasSyncable={syncable.length > 0}
                allSyncing={allSyncing}
                titleId={titleId}
                onConnect={props.onConnect}
            />
            <ListBody list={props} sync={sync} onRemove={setRemoving} />
            {props.stalled ? <output className="text-sm text-content-muted">{t('banks.stalled')}</output> : null}
            {removing === null ? null : (
                <RemoveConnectionDialog
                    connection={removing}
                    onClose={(): void => {
                        setRemoving(null);
                    }}
                />
            )}
        </Card>
    );
}
