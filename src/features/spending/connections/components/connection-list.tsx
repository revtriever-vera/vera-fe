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
import { normalizeBankName } from '../lib/institution-match';
import { useConnectionSync, type ConnectionSync } from '../lib/use-connection-sync';
import { ConnectionRow, type ConnectionRowActions } from './connection-row';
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

function countBankNames(connections: readonly ConnectionView[], fallback: string): ReadonlyMap<string, number> {
    const counts: Map<string, number> = new Map<string, number>();
    for (const connection of connections) {
        const key: string = normalizeBankName(connection.connectorName ?? fallback);
        counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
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

interface RowsViewProps {
    readonly connections: readonly ConnectionView[];
    readonly now: Date;
    readonly highlightedId: string | null;
    readonly reauthorizingId: string | null;
    readonly checkingId: string | null;
    readonly baseActions: Omit<ConnectionRowActions, 'reauthorizing' | 'checking'>;
}

function RowsView({ connections, now, highlightedId, reauthorizingId, checkingId, baseActions }: RowsViewProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const fallback: string = t('banks.unknownBank');
    const counts: ReadonlyMap<string, number> = countBankNames(connections, fallback);
    return (
        <ul className="flex flex-col gap-3">
            {connections.map((connection: ConnectionView): ReactElement => {
                const key: string = normalizeBankName(connection.connectorName ?? fallback);
                const actions: ConnectionRowActions = {
                    ...baseActions,
                    reauthorizing: reauthorizingId === connection.id,
                    checking: checkingId === connection.id
                };
                return (
                    <ConnectionRow
                        key={connection.id}
                        connection={connection}
                        now={now}
                        highlighted={highlightedId === connection.id}
                        duplicateBank={(counts.get(key) ?? 0) > 1}
                        actions={actions}
                    />
                );
            })}
        </ul>
    );
}

function ListSectionBody({ view, onConnect }: { readonly view: RowsViewProps; readonly onConnect: () => void }): ReactElement {
    if (view.connections.length === 0) {
        return <EmptyConnections onConnect={onConnect} />;
    }
    return <RowsView {...view} />;
}

function syncSummary(connections: readonly ConnectionView[]): { readonly hasSyncable: boolean; readonly allSyncing: boolean } {
    const syncable: readonly ConnectionView[] = connections.filter((item: ConnectionView): boolean => canSyncStatus(item.status));
    return {
        hasSyncable: syncable.length > 0,
        allSyncing: syncable.length > 0 && syncable.every((item: ConnectionView): boolean => item.syncing)
    };
}

function RemoveSlot({
    connection,
    onClose
}: {
    readonly connection: ConnectionView | null;
    readonly onClose: () => void;
}): ReactElement | null {
    return connection === null ? null : <RemoveConnectionDialog connection={connection} onClose={onClose} />;
}

export function ConnectionList(props: ConnectionListProps): ReactElement {
    const { connections, now, stalled, highlightedId, reauthorizingId, checkingId, onSyncRequested, onConnect, onReauthorize, onCheck } =
        props;
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const titleId: string = useId();
    const sync: ConnectionSync = useConnectionSync(onSyncRequested);
    const [removing, setRemoving] = useState<ConnectionView | null>(null);
    const { hasSyncable, allSyncing } = syncSummary(connections);
    const baseActions: Omit<ConnectionRowActions, 'reauthorizing' | 'checking'> = {
        syncPending: sync.onePending,
        onSync: sync.syncOne,
        onRemove: setRemoving,
        onReauthorize,
        onCheck,
        onConnectAgain: onConnect
    };
    const view: RowsViewProps = { connections, now, highlightedId, reauthorizingId, checkingId, baseActions };
    return (
        <Card className="flex flex-col gap-3" role="region" aria-labelledby={titleId}>
            <ListHeader
                sync={sync}
                hasConnections={connections.length > 0}
                hasSyncable={hasSyncable}
                allSyncing={allSyncing}
                titleId={titleId}
                onConnect={onConnect}
            />
            <ListSectionBody view={view} onConnect={onConnect} />
            {stalled ? <output className="text-sm text-content-muted">{t('banks.stalled')}</output> : null}
            <RemoveSlot
                connection={removing}
                onClose={(): void => {
                    setRemoving(null);
                }}
            />
        </Card>
    );
}
