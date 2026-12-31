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

function runSig(run: ConnectionView['lastRun']): string {
    return run === null ? '' : `${run.startedAt}:${run.finishedAt ?? ''}:${run.status}`;
}

function isMatchingRetry(conn: ConnectionView, pending: PendingRetry, now: number): boolean {
    return (
        pending.epoch === epoch &&
        now < pending.deadline &&
        !conn.syncing &&
        conn.lastRun?.status === 'failed' &&
        runSig(conn.lastRun) === pending.sig
    );
}

export function rememberSyncRetry(queryClient: QueryClient, connection: ConnectionView | null, now: number = Date.now()): void {
    if (connection === null || connection.syncing || connection.lastRun?.status !== 'failed') {
        return;
    }
    const map: Map<string, PendingRetry> = retries.get(queryClient) ?? new Map<string, PendingRetry>();
    retries.set(queryClient, map);
    map.set(connection.id, { sig: runSig(connection.lastRun), deadline: now + POLL_WINDOW_MS, epoch });
    queryClient.setQueryData<ConnectionsResponse>(
        spendingKeys.connections(),
        (old: ConnectionsResponse | undefined): ConnectionsResponse | undefined =>
            old === undefined ? old : applySyncRetries(queryClient, old, now)
    );
}

export function clearSyncRetry(queryClient: QueryClient, connectionId: string): void {
    retries.get(queryClient)?.delete(connectionId);
}

export function applySyncRetry(queryClient: QueryClient, conn: ConnectionView, now: number = Date.now()): ConnectionView {
    const map: Map<string, PendingRetry> | undefined = retries.get(queryClient);
    const pending: PendingRetry | undefined = map?.get(conn.id);
    if (map === undefined || pending === undefined) {
        return conn;
    }
    if (isMatchingRetry(conn, pending, now)) {
        return { ...conn, syncing: true, lastRun: null };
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

export function isConnectionSyncing(connection: ConnectionView): boolean {
    return connection.syncing || classifyConnectionPhase(connection) === 'syncing';
}

export function anySyncing(connections: readonly ConnectionView[]): boolean {
    return connections.some(isConnectionSyncing);
}

export function shouldPoll(connections: readonly ConnectionView[], startedAt: number, now: number): boolean {
    return anySyncing(connections) && now - startedAt < POLL_WINDOW_MS;
}
