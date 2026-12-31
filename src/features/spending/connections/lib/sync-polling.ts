import type { QueryClient } from '@tanstack/react-query';
import { tokenStore } from '@/shared/lib/api/token-store';
import { spendingKeys } from '../../api/spending-keys';
import type { ConnectionsResponse, ConnectionView } from '../../types';
import { classifyConnectionPhase } from './bank-return-state';

export const POLL_INTERVAL_MS: number = 3000;
export const POLL_WINDOW_MS: number = 120_000;

type PendingRetry = { readonly sig: string; readonly deadline: number; readonly epoch: number };

const retries: WeakMap<QueryClient, Map<string, PendingRetry>> = new WeakMap();
let epoch: number = 0;

tokenStore.subscribe((token: string | null): void => {
    if (token === null) {
        epoch += 1;
    }
});

const runSig = (run: ConnectionView['lastRun']): string => (run === null ? '' : `${run.startedAt}:${run.finishedAt ?? ''}:${run.status}`);
const asSyncing = (conn: ConnectionView): ConnectionView => ({ ...conn, syncing: true, lastRun: null });
const isMatchingRetry = (conn: ConnectionView, pending: PendingRetry, now: number): boolean =>
    pending.epoch === epoch &&
    now < pending.deadline &&
    !conn.syncing &&
    conn.lastRun?.status === 'failed' &&
    runSig(conn.lastRun) === pending.sig;

export function rememberSyncRetries(queryClient: QueryClient, items: readonly ConnectionView[], now: number = Date.now()): void {
    const registered: Map<string, PendingRetry> = new Map<string, PendingRetry>();
    const map: Map<string, PendingRetry> = retries.get(queryClient) ?? new Map<string, PendingRetry>();
    for (const item of items) {
        if (!item.syncing && item.lastRun?.status === 'failed') {
            const entry: PendingRetry = { sig: runSig(item.lastRun), deadline: now + POLL_WINDOW_MS, epoch };
            map.set(item.id, entry);
            registered.set(item.id, entry);
        }
    }
    if (registered.size === 0) {
        return;
    }
    retries.set(queryClient, map);
    queryClient.setQueryData<ConnectionsResponse>(spendingKeys.connections(), (old: ConnectionsResponse | undefined) => {
        if (old === undefined) {
            return old;
        }
        return {
            ...old,
            connections: old.connections.map((c: ConnectionView): ConnectionView => {
                const entry: PendingRetry | undefined = registered.get(c.id);
                return entry !== undefined && isMatchingRetry(c, entry, now) ? asSyncing(c) : c;
            })
        };
    });
}

export function applySyncRetry(queryClient: QueryClient, conn: ConnectionView, now: number = Date.now()): ConnectionView {
    const map: Map<string, PendingRetry> | undefined = retries.get(queryClient);
    const pending: PendingRetry | undefined = map?.get(conn.id);
    if (map === undefined || pending === undefined) {
        return conn;
    }
    if (isMatchingRetry(conn, pending, now)) {
        return asSyncing(conn);
    }
    map.delete(conn.id);
    return conn;
}

export function applySyncRetries(queryClient: QueryClient, data: ConnectionsResponse, now: number = Date.now()): ConnectionsResponse {
    if ((retries.get(queryClient)?.size ?? 0) === 0) {
        return data;
    }
    return { ...data, connections: data.connections.map((item: ConnectionView): ConnectionView => applySyncRetry(queryClient, item, now)) };
}

export const isConnectionSyncing = (connection: ConnectionView): boolean =>
    connection.syncing || classifyConnectionPhase(connection) === 'syncing';
export const anySyncing = (connections: readonly ConnectionView[]): boolean => connections.some(isConnectionSyncing);
export const shouldPoll = (connections: readonly ConnectionView[], startedAt: number, now: number): boolean =>
    anySyncing(connections) && now - startedAt < POLL_WINDOW_MS;
