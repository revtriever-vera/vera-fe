import { useQuery, type QueryClient, type UseQueryResult } from '@tanstack/react-query';
import type { ConnectionView } from '../../types';
import { classifyConnectionPhase } from './bank-return-state';

export const POLL_INTERVAL_MS: number = 3000;
export const POLL_WINDOW_MS: number = 120_000;

const SYNC_REQUESTED_KEY: readonly ['spending', 'sync-requested-at'] = ['spending', 'sync-requested-at'] as const;

export function markSyncRequested(queryClient: QueryClient, now: number = Date.now()): number {
    const prev: number = queryClient.getQueryData<number>(SYNC_REQUESTED_KEY) ?? 0;
    const next: number = Math.max(prev, now);
    queryClient.setQueryDefaults(SYNC_REQUESTED_KEY, { gcTime: Infinity });
    queryClient.setQueryData<number>(SYNC_REQUESTED_KEY, next);
    return next;
}

export function getSyncRequestedAt(queryClient: QueryClient): number | null {
    return queryClient.getQueryData<number>(SYNC_REQUESTED_KEY) ?? null;
}

export function useSyncRequestedAt(): number | null {
    const query: UseQueryResult<number | null> = useQuery<number | null>({
        queryKey: SYNC_REQUESTED_KEY,
        queryFn: (): Promise<number | null> => Promise.resolve(null),
        enabled: false,
        gcTime: Infinity,
        staleTime: Infinity
    });
    return query.data ?? null;
}

export const isSyncWindowActive = (requestedAt: number | null, now: number = Date.now()): boolean =>
    requestedAt !== null && now - requestedAt < POLL_WINDOW_MS;

export const isConnectionSyncing = (connection: ConnectionView): boolean =>
    connection.syncing || classifyConnectionPhase(connection) === 'syncing';
export const anySyncing = (connections: readonly ConnectionView[]): boolean => connections.some(isConnectionSyncing);
export const shouldPoll = (connections: readonly ConnectionView[], startedAt: number, now: number): boolean =>
    anySyncing(connections) && now - startedAt < POLL_WINDOW_MS;
