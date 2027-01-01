import { useId, useState, type ReactElement } from 'react';
import { Landmark, RefreshCw } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/empty-state';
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
    readonly onRemoved: (id: string) => void;
}

interface ListHeaderProps {
    readonly sync: ConnectionSync;
    readonly hasConnections: boolean;
    readonly canSyncAll: boolean;
    readonly allSyncing: boolean;
    readonly titleId: string;
    readonly onConnect: () => void;
}

const MIN_SYNC_ALL_COUNT: number = 2;

function countBankNames(connections: readonly ConnectionView[], fallback: string): ReadonlyMap<string, number> {
    const counts: Map<string, number> = new Map<string, number>();
    for (const connection of connections) {
        const key: string = normalizeBankName(connection.connectorName ?? fallback);
        counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
}

function ListHeader({ sync, hasConnections, canSyncAll, allSyncing, titleId, onConnect }: ListHeaderProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const { canEdit } = useRole();
    return (
        <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id={titleId} className="text-base font-semibold text-content">
                {t('banks.title')}
            </h2>
            {canEdit && hasConnections ? (
                <div className="flex flex-wrap gap-2">
                    {canSyncAll ? (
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
    readonly baseActions: Omit<ConnectionRowActions, 'reauthorizing' | 'reauthorizeDisabled' | 'checking'>;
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
                    reauthorizeDisabled: reauthorizingId !== null,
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

function syncSummary(connections: readonly ConnectionView[]): { readonly canSyncAll: boolean; readonly allSyncing: boolean } {
    const syncable: readonly ConnectionView[] = connections.filter((item: ConnectionView): boolean => canSyncStatus(item.status));
    return {
        canSyncAll: syncable.length >= MIN_SYNC_ALL_COUNT,
        allSyncing: syncable.length >= MIN_SYNC_ALL_COUNT && syncable.every((item: ConnectionView): boolean => item.syncing)
    };
}

function RemoveSlot({
    connection,
    onRemoved,
    onClose
}: {
    readonly connection: ConnectionView | null;
    readonly onRemoved: (id: string) => void;
    readonly onClose: () => void;
}): ReactElement | null {
    return connection === null ? null : <RemoveConnectionDialog connection={connection} onRemoved={onRemoved} onClose={onClose} />;
}

export function ConnectionList(props: ConnectionListProps): ReactElement {
    const { connections, now, stalled, highlightedId, reauthorizingId, checkingId, onSyncRequested, onConnect, onReauthorize, onCheck } =
        props;
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const titleId: string = useId();
    const sync: ConnectionSync = useConnectionSync(onSyncRequested);
    const [removing, setRemoving] = useState<ConnectionView | null>(null);
    const { canSyncAll, allSyncing } = syncSummary(connections);
    const baseActions: Omit<ConnectionRowActions, 'reauthorizing' | 'reauthorizeDisabled' | 'checking'> = {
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
                canSyncAll={canSyncAll}
                allSyncing={allSyncing}
                titleId={titleId}
                onConnect={onConnect}
            />
            <ListSectionBody view={view} onConnect={onConnect} />
            {stalled ? <output className="text-sm text-content-muted">{t('banks.stalled')}</output> : null}
            <RemoveSlot
                connection={removing}
                onRemoved={props.onRemoved}
                onClose={(): void => {
                    setRemoving(null);
                }}
            />
        </Card>
    );
}
