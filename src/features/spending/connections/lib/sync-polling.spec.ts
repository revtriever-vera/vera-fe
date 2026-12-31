import { describe, expect, it } from 'vitest';
import type { ConnectionView } from '../../types';
import { connectionView } from '../../../../../test/fixtures/spending';
import { anySyncing, POLL_WINDOW_MS, shouldPoll } from './sync-polling';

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
