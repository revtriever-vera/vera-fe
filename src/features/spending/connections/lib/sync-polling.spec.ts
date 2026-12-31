import { afterEach, describe, expect, it, vi } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import type { ConnectionView } from '../../types';
import { connectionView } from '../../../../../test/fixtures/spending';
import { anySyncing, getSyncRequestedAt, isSyncWindowActive, markSyncRequested, POLL_WINDOW_MS, shouldPoll } from './sync-polling';

afterEach((): void => {
    vi.useRealTimers();
});

const SYNCING: ConnectionView[] = [connectionView({ syncing: true })];
const PENDING_INITIAL: ConnectionView[] = [connectionView({ status: 'active', syncing: false, lastSuccessAt: null, lastRun: null })];
const FAILED_INITIAL: ConnectionView[] = [
    connectionView({
        status: 'active',
        syncing: false,
        lastSuccessAt: null,
        lastRun: {
            trigger: 'initial',
            status: 'failed',
            startedAt: '2026-10-01T12:00:00.000Z',
            finishedAt: '2026-10-01T12:01:00.000Z',
            inserted: 0,
            failureCode: 'provider_error'
        }
    })
];
const IDLE: ConnectionView[] = [connectionView({ syncing: false })];

describe('shouldPoll', () => {
    it('continua enquanto alguém sincroniza dentro da janela', () => {
        expect(shouldPoll(SYNCING, 1000, 1000 + POLL_WINDOW_MS - 1)).toBe(true);
        expect(shouldPoll(PENDING_INITIAL, 1000, 1000 + POLL_WINDOW_MS - 1)).toBe(true);
    });

    it('para depois de 2 minutos', () => {
        expect(shouldPoll(SYNCING, 1000, 1000 + POLL_WINDOW_MS)).toBe(false);
        expect(shouldPoll(PENDING_INITIAL, 1000, 1000 + POLL_WINDOW_MS)).toBe(false);
    });

    it('para quando ninguém está sincronizando ou a primeira importação falhou', () => {
        expect(shouldPoll(IDLE, 1000, 1001)).toBe(false);
        expect(shouldPoll(FAILED_INITIAL, 1000, 1001)).toBe(false);
        expect(shouldPoll([], 1000, 1001)).toBe(false);
    });
});

describe('anySyncing', () => {
    it('vê se ao menos uma conexão sincroniza ou aguarda primeira importação', () => {
        expect(anySyncing([...IDLE, ...SYNCING])).toBe(true);
        expect(anySyncing([...IDLE, ...PENDING_INITIAL])).toBe(true);
        expect(anySyncing(FAILED_INITIAL)).toBe(false);
        expect(anySyncing(IDLE)).toBe(false);
    });
});

describe('syncRequestedAt', () => {
    it('adiar a janela nunca a encurta e limpa ao remover queries da sessão', () => {
        const client: QueryClient = new QueryClient();
        expect(getSyncRequestedAt(client)).toBeNull();
        expect(isSyncWindowActive(getSyncRequestedAt(client), 1000)).toBe(false);

        expect(markSyncRequested(client, 5000)).toBe(5000);
        expect(markSyncRequested(client, 3000)).toBe(5000);
        expect(getSyncRequestedAt(client)).toBe(5000);
        expect(isSyncWindowActive(getSyncRequestedAt(client), 5000 + POLL_WINDOW_MS - 1)).toBe(true);
        expect(isSyncWindowActive(getSyncRequestedAt(client), 5000 + POLL_WINDOW_MS)).toBe(false);

        client.removeQueries();
        expect(getSyncRequestedAt(client)).toBeNull();
    });

    it('não é coletado pelo TanStack Query após 5 minutos sem observadores e continua limpando na saída', () => {
        vi.useFakeTimers();
        const client: QueryClient = new QueryClient();
        const start: number = Date.now();
        markSyncRequested(client, start);

        vi.advanceTimersByTime(4 * 60_000);
        const refreshed: number = Date.now();
        markSyncRequested(client, refreshed);

        vi.advanceTimersByTime(2 * 60_000);
        expect(getSyncRequestedAt(client)).toBe(refreshed);

        client.removeQueries();
        expect(getSyncRequestedAt(client)).toBeNull();
    });
});
