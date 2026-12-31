import { useCallback, useEffect, useMemo, useRef, type RefObject } from 'react';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import { invalidateSpending } from '../../api/invalidate-spending';
import type { ConnectionsResponse, ConnectionView } from '../../types';
import { classifyConnectionPhase } from '../lib/bank-return-state';
import { applySyncRetry } from '../lib/sync-polling';
import type { ConnectionCheckResponse } from '../types';
import { invalidateConnections } from './invalidate-connections';
import { fetchConnectionsList } from './use-connections.query';
import { runGuardedRequest, useMountedRef } from './use-direct-request';

export type CheckOutcome = { readonly skipped: true } | { readonly skipped: false; readonly connection: ConnectionView | null };
type CheckOptions = { readonly mode?: 'check' | 'list'; readonly trigger?: 'auto' | 'manual' };
type ActiveCheck = { readonly seq: number; readonly controller: AbortController };

export interface ConnectionChecker {
    readonly run: (connectionId: string, options?: CheckOptions) => Promise<CheckOutcome>;
    readonly cancel: (connectionId?: string) => void;
}

async function postCheck(id: string, signal?: AbortSignal): Promise<ConnectionCheckResponse> {
    return unwrap(await apiClient.POST('/spending/connections/{id}/check', { params: { path: { id } }, signal }));
}

async function invalidateAfterCheck(queryClient: QueryClient, connection: ConnectionView): Promise<void> {
    await invalidateConnections(queryClient);
    if (classifyConnectionPhase(connection) === 'ready') {
        await invalidateSpending(queryClient);
    }
}

async function fetchStatus(
    queryClient: QueryClient,
    id: string,
    mode: 'check' | 'list',
    signal: AbortSignal
): Promise<ConnectionView | null> {
    if (mode === 'check') {
        const res: ConnectionCheckResponse = await runGuardedRequest((): Promise<ConnectionCheckResponse> => postCheck(id, signal), {
            signal,
            onFreshSuccess: (result: ConnectionCheckResponse): Promise<void> => invalidateAfterCheck(queryClient, result.connection)
        });
        return applySyncRetry(queryClient, res.connection);
    }
    const data: ConnectionsResponse = await fetchConnectionsList(queryClient, signal, (list: ConnectionsResponse): void => {
        const ready: ConnectionView | undefined = list.connections.find((item: ConnectionView): boolean => item.id === id);
        if (ready !== undefined && classifyConnectionPhase(ready) === 'ready') {
            void invalidateSpending(queryClient);
        }
    });
    return data.connections.find((item: ConnectionView): boolean => item.id === id) ?? null;
}

function abortEntries(active: Map<string, ActiveCheck>, id?: string): void {
    if (id !== undefined) {
        active.get(id)?.controller.abort();
        active.delete(id);
        return;
    }
    for (const entry of active.values()) {
        entry.controller.abort();
    }
    active.clear();
}

function beginCheck(
    active: Map<string, ActiveCheck>,
    seqRef: RefObject<number>,
    id: string,
    trigger: 'auto' | 'manual'
): ActiveCheck | null {
    const existing: ActiveCheck | undefined = active.get(id);
    if (trigger === 'auto' && existing !== undefined) {
        return null;
    }
    existing?.controller.abort();
    const seq: number = seqRef.current + 1;
    seqRef.current = seq;
    const entry: ActiveCheck = { seq, controller: new AbortController() };
    active.set(id, entry);
    return entry;
}

async function executeChecked(
    queryClient: QueryClient,
    active: Map<string, ActiveCheck>,
    mountedRef: RefObject<boolean>,
    seqRef: RefObject<number>,
    id: string,
    mode: 'check' | 'list',
    trigger: 'auto' | 'manual'
): Promise<CheckOutcome> {
    const entry: ActiveCheck | null = beginCheck(active, seqRef, id, trigger);
    if (entry === null) {
        return { skipped: true };
    }
    const current = (): boolean => mountedRef.current && active.get(id)?.seq === entry.seq;
    try {
        const connection: ConnectionView | null = await fetchStatus(queryClient, id, mode, entry.controller.signal);
        return current() ? { skipped: false, connection } : { skipped: true };
    } catch (error: unknown) {
        if (!current()) {
            return { skipped: true };
        }
        throw error;
    } finally {
        if (active.get(id)?.seq === entry.seq) {
            active.delete(id);
        }
    }
}

export function useConnectionChecker(): ConnectionChecker {
    const queryClient: QueryClient = useQueryClient();
    const activeRef: RefObject<Map<string, ActiveCheck>> = useRef<Map<string, ActiveCheck>>(new Map());
    const seqRef: RefObject<number> = useRef<number>(0);
    const mountedRef: RefObject<boolean> = useMountedRef();
    useEffect((): (() => void) => {
        const active: Map<string, ActiveCheck> = activeRef.current;
        return (): void => {
            abortEntries(active);
        };
    }, []);
    const run: ConnectionChecker['run'] = useCallback(
        (id: string, options?: CheckOptions): Promise<CheckOutcome> =>
            executeChecked(queryClient, activeRef.current, mountedRef, seqRef, id, options?.mode ?? 'check', options?.trigger ?? 'manual'),
        [mountedRef, queryClient]
    );
    const cancel: ConnectionChecker['cancel'] = useCallback((id?: string): void => {
        abortEntries(activeRef.current, id);
    }, []);
    return useMemo((): ConnectionChecker => ({ run, cancel }), [cancel, run]);
}
