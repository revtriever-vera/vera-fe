import { useCallback, useRef, useState, type RefObject } from 'react';
import { useQuery, useQueryClient, type Query, type QueryClient, type QueryState, type UseQueryResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import { invalidateSpending } from '../../api/invalidate-spending';
import { spendingKeys } from '../../api/spending-keys';
import type { ConnectionsResponse, ConnectionView } from '../../types';
import { classifyConnectionPhase } from '../lib/bank-return-state';
import { anySyncing, getSyncRequestedAt, isSyncWindowActive, POLL_INTERVAL_MS, shouldPoll, useSyncRequestedAt } from '../lib/sync-polling';
import { runGuardedRequest } from './use-direct-request';

export interface ConnectionsState {
    readonly query: UseQueryResult<ConnectionsResponse>;
    readonly stalled: boolean;
    readonly restartPolling: (since?: number) => void;
}

type ConnectionsQuery = Query<ConnectionsResponse, Error, ConnectionsResponse, ReturnType<typeof spendingKeys.connections>>;

function invalidateSpendingIfUpdated(
    queryClient: QueryClient,
    previous: ConnectionsResponse | undefined,
    next: ConnectionsResponse,
    trackedId?: string
): void {
    if (previous === undefined) {
        const ready: ConnectionView | undefined =
            trackedId === undefined ? undefined : next.connections.find((item: ConnectionView): boolean => item.id === trackedId);
        if (ready !== undefined && classifyConnectionPhase(ready) === 'ready') {
            void invalidateSpending(queryClient);
        }
        return;
    }
    const prevSuccess: Map<string, string | null> = new Map<string, string | null>(
        previous.connections.map((item: ConnectionView): readonly [string, string | null] => [item.id, item.lastSuccessAt])
    );
    const finishedSync: boolean = anySyncing(previous.connections) && !anySyncing(next.connections);
    const advancedSuccess: boolean = next.connections.some(
        (item: ConnectionView): boolean => item.lastSuccessAt !== null && prevSuccess.get(item.id) !== item.lastSuccessAt
    );
    if (finishedSync || advancedSuccess) {
        void invalidateSpending(queryClient);
    }
}

function nextPollInterval(queryClient: QueryClient, current: ConnectionsQuery, startedAtRef: RefObject<number | null>): number | false {
    const now: number = Date.now();
    const list: readonly ConnectionView[] = current.state.data?.connections ?? [];
    if (anySyncing(list)) {
        const since: number = startedAtRef.current ?? now;
        startedAtRef.current = since;
        if (shouldPoll(list, since, now)) {
            return POLL_INTERVAL_MS;
        }
    }
    return isSyncWindowActive(getSyncRequestedAt(queryClient), now) ? POLL_INTERVAL_MS : false;
}

export async function fetchConnectionsList(
    queryClient: QueryClient,
    signal?: AbortSignal,
    trackedId?: string
): Promise<ConnectionsResponse> {
    return runGuardedRequest(async (): Promise<ConnectionsResponse> => unwrap(await apiClient.GET('/spending/connections', { signal })), {
        signal,
        onFreshSuccess: (data: ConnectionsResponse): void => {
            const previous: ConnectionsResponse | undefined = queryClient.getQueryData<ConnectionsResponse>(spendingKeys.connections());
            queryClient.setQueryData(spendingKeys.connections(), data);
            invalidateSpendingIfUpdated(queryClient, previous, data, trackedId);
        }
    });
}

export function useConnections(): ConnectionsState {
    const queryClient: QueryClient = useQueryClient();
    const syncRequestedAt: number | null = useSyncRequestedAt();
    const cached: QueryState<ConnectionsResponse> | undefined = queryClient.getQueryState<ConnectionsResponse>(spendingKeys.connections());
    const [startedAt, setStartedAt] = useState<number | null>((): number | null =>
        anySyncing(cached?.data?.connections ?? []) ? Date.now() : null
    );
    const startedAtRef: RefObject<number | null> = useRef<number | null>(startedAt);
    const updateStartedAt: (next: number | null) => void = useCallback((next: number | null): void => {
        startedAtRef.current = next;
        setStartedAt(next);
    }, []);
    const restartPolling: (since?: number) => void = useCallback(
        (since?: number): void => {
            updateStartedAt(Math.max(startedAtRef.current ?? 0, since ?? Date.now()));
        },
        [updateStartedAt]
    );
    const query: UseQueryResult<ConnectionsResponse> = useQuery({
        queryKey: spendingKeys.connections(),
        queryFn: async ({ signal }): Promise<ConnectionsResponse> => {
            const data: ConnectionsResponse = unwrap(await apiClient.GET('/spending/connections', { signal }));
            const previous: ConnectionsResponse | undefined = queryClient.getQueryData<ConnectionsResponse>(spendingKeys.connections());
            invalidateSpendingIfUpdated(queryClient, previous, data);
            updateStartedAt(anySyncing(data.connections) ? (startedAtRef.current ?? Date.now()) : null);
            return data;
        },
        refetchInterval: (current: ConnectionsQuery): number | false => nextPollInterval(queryClient, current, startedAtRef)
    });
    const connections: readonly ConnectionView[] = query.data?.connections ?? [];
    const stalled: boolean =
        anySyncing(connections) &&
        startedAt !== null &&
        !shouldPoll(connections, startedAt, query.dataUpdatedAt) &&
        !isSyncWindowActive(syncRequestedAt, query.dataUpdatedAt);
    return { query, stalled, restartPolling };
}
