import { useCallback, useRef, useState, type RefObject } from 'react';
import { useQuery, useQueryClient, type Query, type QueryClient, type UseQueryResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import { invalidateSpending } from '../../api/invalidate-spending';
import { spendingKeys } from '../../api/spending-keys';
import type { ConnectionsResponse, ConnectionView } from '../../types';
import { anySyncing, POLL_INTERVAL_MS, shouldPoll } from '../lib/sync-polling';

export interface ConnectionsState {
    readonly query: UseQueryResult<ConnectionsResponse>;
    readonly stalled: boolean;
    readonly restartPolling: (since?: number) => void;
}

type ConnectionsQuery = Query<ConnectionsResponse, Error, ConnectionsResponse, ReturnType<typeof spendingKeys.connections>>;

export async function fetchConnectionsList(queryClient: QueryClient): Promise<ConnectionsResponse> {
    const data: ConnectionsResponse = unwrap(await apiClient.GET('/spending/connections'));
    queryClient.setQueryData(spendingKeys.connections(), data);
    return data;
}

export function useConnections(): ConnectionsState {
    const queryClient: QueryClient = useQueryClient();
    const startedAtRef: RefObject<number | null> = useRef<number | null>(null);
    const [startedAt, setStartedAt] = useState<number | null>(null);
    const wasSyncing: RefObject<boolean> = useRef<boolean>(false);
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
            const data: ConnectionsResponse = unwrap(await apiClient.GET('/spending/connections', { signal }));
            const syncing: boolean = anySyncing(data.connections);
            if (wasSyncing.current && !syncing) {
                void invalidateSpending(queryClient);
            }
            wasSyncing.current = syncing;
            updateStartedAt(syncing ? (startedAtRef.current ?? Date.now()) : null);
            return data;
        },
        refetchInterval: (current: ConnectionsQuery): number | false => {
            const list: readonly ConnectionView[] = current.state.data?.connections ?? [];
            const since: number | null = startedAtRef.current;
            return since !== null && shouldPoll(list, since, Date.now()) ? POLL_INTERVAL_MS : false;
        }
    });
    const connections: readonly ConnectionView[] = query.data?.connections ?? [];
    const stalled: boolean = anySyncing(connections) && startedAt !== null && !shouldPoll(connections, startedAt, query.dataUpdatedAt);
    return { query, stalled, restartPolling };
}
