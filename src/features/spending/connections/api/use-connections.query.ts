import { useCallback, useRef, useState, type RefObject } from 'react';
import { useQuery, useQueryClient, type Query, type QueryClient, type QueryState, type UseQueryResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import { invalidateSpending } from '../../api/invalidate-spending';
import { spendingKeys } from '../../api/spending-keys';
import type { ConnectionsResponse, ConnectionView } from '../../types';
import { anySyncing, getSyncRequestedAt, isSyncWindowActive, POLL_INTERVAL_MS, shouldPoll } from '../lib/sync-polling';
import { runGuardedRequest } from './use-direct-request';

export interface ConnectionsState {
    readonly query: UseQueryResult<ConnectionsResponse>;
    readonly stalled: boolean;
    readonly restartPolling: (since?: number) => void;
}

type ConnectionsQuery = Query<ConnectionsResponse, Error, ConnectionsResponse, ReturnType<typeof spendingKeys.connections>>;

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
    onFresh?: (data: ConnectionsResponse) => void
): Promise<ConnectionsResponse> {
    return runGuardedRequest(async (): Promise<ConnectionsResponse> => unwrap(await apiClient.GET('/spending/connections', { signal })), {
        signal,
        onFreshSuccess: (data: ConnectionsResponse): void => {
            queryClient.setQueryData(spendingKeys.connections(), data);
            onFresh?.(data);
        }
    });
}

export function useConnections(): ConnectionsState {
    const queryClient: QueryClient = useQueryClient();
    const cached: QueryState<ConnectionsResponse> | undefined = queryClient.getQueryState<ConnectionsResponse>(spendingKeys.connections());
    const [startedAt, setStartedAt] = useState<number | null>((): number | null =>
        anySyncing(cached?.data?.connections ?? []) ? Date.now() : null
    );
    const startedAtRef: RefObject<number | null> = useRef<number | null>(startedAt);
    const wasSyncing: RefObject<boolean> = useRef<boolean>(startedAt !== null);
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
            const syncing: boolean = anySyncing(data.connections);
            if (wasSyncing.current && !syncing) {
                void invalidateSpending(queryClient);
            }
            wasSyncing.current = syncing;
            updateStartedAt(syncing ? (startedAtRef.current ?? Date.now()) : null);
            return data;
        },
        refetchInterval: (current: ConnectionsQuery): number | false => nextPollInterval(queryClient, current, startedAtRef)
    });
    const connections: readonly ConnectionView[] = query.data?.connections ?? [];
    const stalled: boolean =
        anySyncing(connections) &&
        startedAt !== null &&
        !shouldPoll(connections, startedAt, query.dataUpdatedAt) &&
        !isSyncWindowActive(getSyncRequestedAt(queryClient), query.dataUpdatedAt);
    return { query, stalled, restartPolling };
}
