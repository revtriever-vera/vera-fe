import { useCallback, useState, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { RoleGate } from '@/app/providers/role-gate';
import { useRole } from '@/app/providers/use-role';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import { Button } from '@/shared/ui/button';
import { FailureAlert } from '@/shared/ui/failure-alert';
import { Loading, Skeleton } from '@/shared/ui/skeleton';
import { ImportCard } from '../../imports/components/import-card';
import { ImportStatementHost } from '../../imports/components/import-statement-host';
import { InboxShortcutCard } from '../../inbox/components/inbox-shortcut-card';
import type { ConnectionsResponse, ConnectionView } from '../../types';
import { useConnections, type ConnectionsState } from '../api/use-connections.query';
import { ConnectBankModal } from '../components/connect-bank-modal';
import { ConnectionList } from '../components/connection-list';
import { ConnectionProgressBanner } from '../components/connection-progress-banner';
import { findExistingConnectionForBank } from '../lib/institution-match';
import { useAuthorizationTracker, type AuthorizationTracker } from '../lib/use-authorization-tracker';
import { useReauthorizeFlow, type ReauthorizeFlow } from '../lib/use-reauthorize-flow';

function ConnectionsLoading(): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    return (
        <Loading label={t('page.loading')} className="grid gap-section lg:grid-cols-2">
            <Skeleton className="h-64 w-full" />
            <div className="flex flex-col gap-section">
                <Skeleton className="h-40 w-full" />
                <Skeleton className="h-40 w-full" />
            </div>
        </Loading>
    );
}

function ConnectionsFailure({ error, onRetry }: { readonly error: Error; readonly onRetry: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    return (
        <div className="flex flex-col items-start gap-3">
            <FailureAlert error={error} title={t('page.loadError')} />
            <Button variant="secondary" onClick={onRetry}>
                {t('page.retry')}
            </Button>
        </div>
    );
}

function OtherSources(): ReactElement {
    return (
        <div className="flex min-w-0 flex-col gap-section">
            <InboxShortcutCard />
            <RoleGate min="editor">
                <ImportCard />
            </RoleGate>
        </div>
    );
}

function useConflictFocus(
    refetch: () => Promise<{ data?: ConnectionsResponse }>,
    onHighlighted: (id: string) => void
): (bankName: string) => void {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const toast: ToastApi = useToast();
    return useCallback(
        (bankName: string): void => {
            toast.show({ tone: 'neutral', title: t('banks.toasts.inProgressRedirect', { bank: bankName }) });
            void refetch().then((result: { data?: ConnectionsResponse }): void => {
                const match: ConnectionView | null = findExistingConnectionForBank(result.data?.connections ?? [], bankName);
                if (match !== null) {
                    onHighlighted(match.id);
                }
            });
        },
        [refetch, onHighlighted, t, toast]
    );
}

interface ContentProps {
    readonly data: ConnectionsResponse;
    readonly state: ConnectionsState;
}

interface PageModalProps {
    readonly open: boolean;
    readonly connections: readonly ConnectionView[];
    readonly reauth: ReauthorizeFlow;
    readonly tracker: AuthorizationTracker;
    readonly onClose: () => void;
    readonly onFocusConnection: (id: string) => void;
    readonly onStartConflict: (bankName: string) => void;
}

function ConnectModalSlot({
    open,
    connections,
    reauth,
    tracker,
    onClose,
    onFocusConnection,
    onStartConflict
}: PageModalProps): ReactElement | null {
    const { canEdit } = useRole();
    if (!open || !canEdit) {
        return null;
    }
    return (
        <ConnectBankModal
            connections={connections}
            reauthorizingId={reauth.pendingId}
            onClose={onClose}
            onReauthorize={reauth.reauthorize}
            onFocusConnection={onFocusConnection}
            onStartedWithoutRedirect={tracker.trackConnection}
            onStartConflict={onStartConflict}
        />
    );
}

interface ConnectionsGridProps {
    readonly data: ConnectionsResponse;
    readonly state: ConnectionsState;
    readonly highlightedId: string | null;
    readonly reauth: ReauthorizeFlow;
    readonly tracker: AuthorizationTracker;
    readonly onConnect: () => void;
}

function ConnectionsGrid({ data, state, highlightedId, reauth, tracker, onConnect }: ConnectionsGridProps): ReactElement {
    return (
        <div className="grid items-start gap-section lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <div className="min-w-0">
                <ConnectionList
                    connections={data.connections}
                    now={new Date(state.query.dataUpdatedAt)}
                    stalled={state.stalled}
                    highlightedId={highlightedId}
                    reauthorizingId={reauth.pendingId}
                    checkingId={tracker.checkingId}
                    onSyncRequested={state.restartPolling}
                    onConnect={onConnect}
                    onReauthorize={reauth.reauthorize}
                    onCheck={tracker.checkNow}
                />
            </div>
            <OtherSources />
        </div>
    );
}

interface PageControllers {
    readonly connectOpen: boolean;
    readonly highlightedId: string | null;
    readonly tracker: AuthorizationTracker;
    readonly reauth: ReauthorizeFlow;
    readonly openConnect: () => void;
    readonly closeConnect: () => void;
    readonly highlight: (id: string) => void;
    readonly handleStartConflict: (bankName: string) => void;
}

function useConnectionsControllers(data: ConnectionsResponse, state: ConnectionsState): PageControllers {
    const [connectOpen, setConnectOpen] = useState<boolean>(false);
    const [highlightedId, setHighlightedId] = useState<string | null>(null);
    const tracker: AuthorizationTracker = useAuthorizationTracker(data.connections, state.restartPolling);
    const reauth: ReauthorizeFlow = useReauthorizeFlow({
        onStartedWithoutRedirect: tracker.trackConnection,
        onConflict: (connection: ConnectionView): void => {
            setHighlightedId(connection.id);
        }
    });
    const handleStartConflict: (bankName: string) => void = useConflictFocus(state.query.refetch, setHighlightedId);
    const openConnect = (): void => {
        setConnectOpen(true);
    };
    const closeConnect = (): void => {
        setConnectOpen(false);
    };
    return { connectOpen, highlightedId, tracker, reauth, openConnect, closeConnect, highlight: setHighlightedId, handleStartConflict };
}

function ConnectionsContent({ data, state }: ContentProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const ctrl: PageControllers = useConnectionsControllers(data, state);
    return (
        <div className="flex flex-col gap-section">
            <p className="text-sm text-content-muted">{t('page.intro')}</p>
            {ctrl.tracker.tracked === null ? null : (
                <ConnectionProgressBanner connection={ctrl.tracker.tracked} onDismiss={ctrl.tracker.dismissTracked} />
            )}
            <ConnectionsGrid
                data={data}
                state={state}
                highlightedId={ctrl.highlightedId}
                reauth={ctrl.reauth}
                tracker={ctrl.tracker}
                onConnect={ctrl.openConnect}
            />
            <ConnectModalSlot
                open={ctrl.connectOpen}
                connections={data.connections}
                reauth={ctrl.reauth}
                tracker={ctrl.tracker}
                onClose={ctrl.closeConnect}
                onFocusConnection={ctrl.highlight}
                onStartConflict={ctrl.handleStartConflict}
            />
        </div>
    );
}

export function ConnectionsPage(): ReactElement {
    const state: ConnectionsState = useConnections();
    const { data, error, isPending, refetch } = state.query;
    if (isPending) {
        return <ConnectionsLoading />;
    }
    if (data === undefined) {
        return (
            <ConnectionsFailure
                error={error}
                onRetry={(): void => {
                    void refetch();
                }}
            />
        );
    }
    return (
        <>
            <ConnectionsContent data={data} state={state} />
            <ImportStatementHost />
        </>
    );
}
