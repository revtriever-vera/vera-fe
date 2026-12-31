import { useCallback, useRef, useState, type RefObject } from 'react';
import { useQuery, useQueryClient, type Query, type QueryClient, type QueryState, type UseQueryResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import { invalidateSpending } from '../../api/invalidate-spending';
import { spendingKeys } from '../../api/spending-keys';
import type { ConnectionsResponse, ConnectionView } from '../../types';
import { anySyncing, applySyncRetries, POLL_INTERVAL_MS, POLL_WINDOW_MS, shouldPoll } from '../lib/sync-polling';
import { runGuardedRequest } from './use-direct-request';

export interface ConnectionsState {
    readonly query: UseQueryResult<ConnectionsResponse>;
    readonly stalled: boolean;
    readonly restartPolling: (since?: number) => void;
}

type ConnectionsQuery = Query<ConnectionsResponse, Error, ConnectionsResponse, ReturnType<typeof spendingKeys.connections>>;

function syncStartFrom(connections: readonly ConnectionView[], updatedAt: number, now: number = Date.now()): number | null {
    if (!anySyncing(connections)) {
        return null;
    }
    return updatedAt > 0 && now - updatedAt < POLL_WINDOW_MS ? updatedAt : now;
}

function nextPollInterval(current: ConnectionsQuery, startedAtRef: RefObject<number | null>): number | false {
    const list: readonly ConnectionView[] = current.state.data?.connections ?? [];
    const since: number | null = startedAtRef.current ?? syncStartFrom(list, current.state.dataUpdatedAt);
    if (since === null || !anySyncing(list)) {
        return false;
    }
    startedAtRef.current = since;
    return shouldPoll(list, since, Date.now()) ? POLL_INTERVAL_MS : false;
}

export async function fetchConnectionsList(
    queryClient: QueryClient,
    signal?: AbortSignal,
    onFresh?: (data: ConnectionsResponse) => void
): Promise<ConnectionsResponse> {
    return runGuardedRequest(
        async (): Promise<ConnectionsResponse> =>
            applySyncRetries(queryClient, unwrap(await apiClient.GET('/spending/connections', { signal }))),
        {
            signal,
            onFreshSuccess: (data: ConnectionsResponse): void => {
                queryClient.setQueryData(spendingKeys.connections(), data);
                onFresh?.(data);
            }
        }
    );
}

export function useConnections(): ConnectionsState {
    const queryClient: QueryClient = useQueryClient();
    const cached: QueryState<ConnectionsResponse> | undefined = queryClient.getQueryState<ConnectionsResponse>(spendingKeys.connections());
    const [startedAt, setStartedAt] = useState<number | null>((): number | null =>
        syncStartFrom(cached?.data?.connections ?? [], cached?.dataUpdatedAt ?? 0)
    );
    const startedAtRef: RefObject<number | null> = useRef<number | null>(startedAt);
    const wasSyncing: RefObject<boolean> = useRef<boolean>(startedAt !== null);
    const updateStartedAt: (next: number | null) => void = useCallback((next: number | null): void => {
        startedAtRef.current = next;
        setStartedAt(next);
    }, []);
    const restartPolling: (since?: number) => void = useCallback(
        (since?: number): void => {
            updateStartedAt(since ?? Date.now());
        },
        [updateStartedAt]
    );
    const query: UseQueryResult<ConnectionsResponse> = useQuery({
        queryKey: spendingKeys.connections(),
        queryFn: async ({ signal }): Promise<ConnectionsResponse> => {
            const raw: ConnectionsResponse = unwrap(await apiClient.GET('/spending/connections', { signal }));
            const data: ConnectionsResponse = applySyncRetries(queryClient, raw);
            const syncing: boolean = anySyncing(data.connections);
            if (wasSyncing.current && !syncing) {
                void invalidateSpending(queryClient);
            }
            wasSyncing.current = syncing;
            updateStartedAt(syncing ? (startedAtRef.current ?? Date.now()) : null);
            return data;
        },
        refetchInterval: (current: ConnectionsQuery): number | false => nextPollInterval(current, startedAtRef)
    });
    const connections: readonly ConnectionView[] = query.data?.connections ?? [];
    const effectiveStart: number | null = startedAt ?? (query.dataUpdatedAt > 0 ? syncStartFrom(connections, query.dataUpdatedAt) : null);
    const stalled: boolean =
        anySyncing(connections) && effectiveStart !== null && !shouldPoll(connections, effectiveStart, query.dataUpdatedAt);
    return { query, stalled, restartPolling };
}
