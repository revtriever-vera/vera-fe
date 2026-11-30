import { useRef, type ReactElement, type RefObject } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { Button } from '@/shared/ui/button';
import { FailureAlert } from '@/shared/ui/failure-alert';
import { Loading, Skeleton } from '@/shared/ui/skeleton';
import { useNetWorth } from '../api/use-net-worth.query';
import { FollowUpCallout } from '../components/follow-up-callout';
import { NetWorthDialogHost } from '../components/net-worth-dialog-host';
import { NetWorthEmpty } from '../components/net-worth-empty';
import { NetWorthEvolution } from '../components/net-worth-evolution';
import { NetWorthSections } from '../components/net-worth-sections';
import { NetWorthSummary } from '../components/net-worth-summary';
import { groupItems, type NetWorthGroups } from '../lib/net-worth-groups';
import { NetWorthPeopleContext } from '../lib/net-worth-people';
import { useNetWorthDialogs, type NetWorthDialogs } from '../lib/use-net-worth-dialogs';
import { useReopenItem } from '../lib/use-reopen-item';
import { FINANCING_OF, type NetWorthKind, type NetWorthOverview, type NetWorthPerson } from '../types';
import { PageContainer } from '@/shared/ui/page-container';

export interface NetWorthPageProps {
    readonly people: readonly NetWorthPerson[];
}

interface HeaderProps {
    readonly onAdd: (() => void) | null;
    readonly headingRef?: RefObject<HTMLHeadingElement | null>;
}

function Header({ onAdd, headingRef }: HeaderProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    return (
        <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-extrabold outline-none">
                {t('title')}
            </h1>
            {onAdd === null ? null : (
                <Button onClick={onAdd}>
                    <Plus aria-hidden="true" className="size-4" />
                    {t('add')}
                </Button>
            )}
        </div>
    );
}

function PageLoading(): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    return (
        <Loading label={t('loading')} className="flex flex-col gap-section">
            <Skeleton className="h-36 w-full" />
            <Skeleton className="h-48 w-full" />
        </Loading>
    );
}

function PageFailure({
    error,
    retrying,
    onRetry
}: {
    readonly error: Error;
    readonly retrying: boolean;
    readonly onRetry: () => void;
}): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    return (
        <div className="flex flex-col items-start gap-3">
            <FailureAlert error={error} title={t('loadError')} />
            <Button variant="secondary" loading={retrying} onClick={onRetry}>
                {t('retry')}
            </Button>
        </div>
    );
}

function useHeadingFallback(): { readonly headingRef: RefObject<HTMLHeadingElement | null>; readonly refocus: () => void } {
    const headingRef: RefObject<HTMLHeadingElement | null> = useRef<HTMLHeadingElement>(null);
    const refocus = (): void => {
        if (document.activeElement === null || document.activeElement === document.body) {
            headingRef.current?.focus();
        }
    };
    return { headingRef, refocus };
}

function Content({ overview }: { readonly overview: NetWorthOverview }): ReactElement {
    const { canEdit } = useRole();
    const { headingRef, refocus } = useHeadingFallback();
    const dialogs: NetWorthDialogs = useNetWorthDialogs(refocus);
    const reopen: ReturnType<typeof useReopenItem> = useReopenItem();
    const groups: NetWorthGroups = groupItems(overview.items);
    const financing: NetWorthKind | undefined = dialogs.followUp === null ? undefined : FINANCING_OF[dialogs.followUp];
    return (
        <>
            <Header
                headingRef={headingRef}
                onAdd={
                    canEdit
                        ? (): void => {
                              dialogs.openAdd(null);
                          }
                        : null
                }
            />
            <NetWorthSummary overview={overview} />
            <FollowUpCallout
                kind={dialogs.followUp}
                onAccept={(): void => {
                    dialogs.openAdd(financing ?? null);
                }}
                onDismiss={dialogs.dismissFollowUp}
            />
            {groups.assets.length + groups.debts.length === 0 ? <NetWorthEmpty onPick={dialogs.openAdd} /> : null}
            <NetWorthSections overview={overview} groups={groups} onAction={dialogs.openItem} onReopen={reopen} />
            <NetWorthEvolution />
            <NetWorthDialogHost dialogs={dialogs} today={overview.asOf} />
        </>
    );
}

function Body(): ReactElement {
    const netWorth: UseQueryResult<NetWorthOverview> = useNetWorth();
    if (netWorth.data !== undefined) {
        return <Content overview={netWorth.data} />;
    }
    return (
        <>
            <Header onAdd={null} />
            {netWorth.error === null ? (
                <PageLoading />
            ) : (
                <PageFailure error={netWorth.error} retrying={netWorth.isFetching} onRetry={(): void => void netWorth.refetch()} />
            )}
        </>
    );
}

export function NetWorthPage({ people }: NetWorthPageProps): ReactElement {
    return (
        <NetWorthPeopleContext.Provider value={people}>
            <PageContainer as="main">
                <Body />
            </PageContainer>
        </NetWorthPeopleContext.Provider>
    );
}
