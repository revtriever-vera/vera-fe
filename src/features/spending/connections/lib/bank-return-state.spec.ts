import { describe, expect, it } from 'vitest';
import { connectionView } from '../../../../../test/fixtures/spending';
import { classifyConnectionPhase, classifyReturnHint } from './bank-return-state';

describe('bank-return-state', () => {
    it('classifica dicas de cancelamento e erro da URL', () => {
        expect(classifyReturnHint({ cancelled: true })).toBe('cancelled');
        expect(classifyReturnHint({ canceled: true })).toBe('cancelled');
        expect(classifyReturnHint({ error: 'access_denied' })).toBe('cancelled');
        expect(classifyReturnHint({ status: 'canceled' })).toBe('cancelled');
        expect(classifyReturnHint({ error: 'server_error' })).toBe('error');
        expect(classifyReturnHint({ status: 'failed' })).toBe('error');
        expect(classifyReturnHint({ status: 'inventado' })).toBeNull();
    });

    it('só classifica como pronta após a primeira importação concluída', () => {
        expect(
            classifyConnectionPhase(connectionView({ status: 'active', syncing: false, lastSuccessAt: '2026-10-01T12:00:00.000Z' }))
        ).toBe('ready');
        expect(classifyConnectionPhase(connectionView({ status: 'active', syncing: true, lastSuccessAt: null, lastRun: null }))).toBe(
            'syncing'
        );
        expect(classifyConnectionPhase(connectionView({ status: 'active', syncing: false, lastSuccessAt: null, lastRun: null }))).toBe(
            'syncing'
        );
        expect(
            classifyConnectionPhase(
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
            )
        ).toBe('sync_failed');
    });

    it('classifica os demais estados apenas pela resposta da API', () => {
        expect(classifyConnectionPhase(connectionView({ status: 'awaiting_authorization' }))).toBe('awaiting');
        expect(classifyConnectionPhase(connectionView({ status: 'expired' }))).toBe('expired');
        expect(classifyConnectionPhase(connectionView({ status: 'revoked' }))).toBe('revoked');
        expect(classifyConnectionPhase(connectionView({ status: 'needs_attention' }))).toBe('attention');
        expect(classifyConnectionPhase(connectionView({ status: 'paused' }))).toBe('attention');
    });
});
