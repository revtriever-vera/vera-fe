import { useState, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { RoleGate } from '@/app/providers/role-gate';
import { useSession } from '@/app/providers/session-provider';
import { useTutorialProgress, type TutorialProgress } from '@/shared/lib/use-tutorial-progress';
import { cn } from '@/shared/lib/cn';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { FailureAlert } from '@/shared/ui/failure-alert';
import { Loading, Skeleton } from '@/shared/ui/skeleton';
import { ImportCard } from '../../imports/components/import-card';
import { ImportStatementHost } from '../../imports/components/import-statement-host';
import { InboxShortcutCard } from '../../inbox/components/inbox-shortcut-card';
import type { ConnectionsResponse } from '../../types';
import { useConnections, type ConnectionsState } from '../api/use-connections.query';
import { ConnectionList } from '../components/connection-list';
import { CredentialsCard, type CredentialsCardProps, type EditMode } from '../components/credentials-card';
import { PluggyTutorial } from '../components/pluggy-tutorial';

function ConnectionsLoading(): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    return (
        <Loading label={t('page.loading')} className="grid gap-section lg:grid-cols-2">
            <Skeleton className="h-96 w-full" />
            <div className="flex flex-col gap-section">
                <Skeleton className="h-48 w-full" />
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

interface ContentProps {
    readonly data: ConnectionsResponse;
    readonly state: ConnectionsState;
    readonly companyId: string;
    readonly isOwner: boolean;
}

interface OwnerCredentialsProps extends CredentialsCardProps {
    readonly isOwner: boolean;
}

function OwnerCredentials({ isOwner, ...props }: OwnerCredentialsProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    if (!isOwner) {
        return <Alert tone="caution" title={t('credentials.ownerOnly')} />;
    }
    return <CredentialsCard {...props} />;
}

function OtherSources(): ReactElement {
    return (
        <>
            <InboxShortcutCard />
            <RoleGate min="editor">
                <ImportCard />
            </RoleGate>
        </>
    );
}

interface ConnectionsView {
    readonly expanded: boolean;
    readonly focusStep: number | null;
    readonly editing: EditMode | null;
    readonly setExpanded: (expanded: boolean) => void;
    readonly setEditing: (mode: EditMode | null) => void;
    readonly showStep: (step: number) => void;
    readonly rotate: () => void;
}

function useConnectionsView(connected: boolean): ConnectionsView {
    const [expanded, setExpanded] = useState<boolean>(!connected);
    const [focusStep, setFocusStep] = useState<number | null>(null);
    const [editing, setEditing] = useState<EditMode | null>(null);
    const showStep = (step: number): void => {
        setExpanded(true);
        setFocusStep(step);
    };
    const rotate = (): void => {
        setEditing('rotate');
    };
    return { expanded, focusStep, editing, setExpanded, setEditing, showStep, rotate };
}

function ConnectionsIntro({ data }: Pick<ContentProps, 'data'>): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    return (
        <>
            <p className="text-sm text-content-muted">{t('page.intro')}</p>
            {data.credentials.configured && data.credentials.status === 'invalid' ? (
                <Alert tone="caution" title={t('credentials.configured.invalidTitle')} detail={t('credentials.configured.invalidDetail')} />
            ) : null}
        </>
    );
}

function ConnectionsContent({ data, state, companyId, isOwner }: ContentProps): ReactElement {
    const configured: boolean = data.credentials.configured;
    const hasBanks: boolean = data.connections.length > 0;
    const progress: TutorialProgress = useTutorialProgress(companyId, configured, hasBanks);
    const view: ConnectionsView = useConnectionsView(configured && hasBanks);
    const owner: OwnerCredentialsProps = {
        hasBanks,
        onStart: progress.startForm,
        isOwner,
        credentials: data.credentials,
        editing: view.editing,
        onEditingChange: view.setEditing
    };
    return (
        <div className="flex flex-col gap-section">
            <ConnectionsIntro data={data} />
            <div className="grid items-start gap-section lg:grid-cols-2">
                <div className={cn('min-w-0 lg:order-1', configured ? 'order-2' : 'order-1')}>
                    <PluggyTutorial progress={progress} {...view} onExpandedChange={view.setExpanded} />
                </div>
                <div className={cn('flex min-w-0 flex-col gap-section lg:order-2', configured ? 'order-1' : 'order-2')}>
                    <OwnerCredentials {...owner} />
                    <ConnectionList
                        connections={data.connections}
                        now={new Date(state.query.dataUpdatedAt)}
                        stalled={state.stalled}
                        onSyncRequested={state.restartPolling}
                        onShowStep={view.showStep}
                        onRotate={view.rotate}
                    />
                    <OtherSources />
                </div>
            </div>
        </div>
    );
}

export function ConnectionsPage(): ReactElement {
    const { user } = useSession();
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
            <ConnectionsContent
                key={user?.companyId}
                data={data}
                state={state}
                companyId={user?.companyId ?? ''}
                isOwner={user?.role === 'owner'}
            />
            <ImportStatementHost />
        </>
    );
}
