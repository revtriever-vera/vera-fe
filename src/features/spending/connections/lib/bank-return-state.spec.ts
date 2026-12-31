import { describe, expect, it } from 'vitest';
import type { ConnectionView } from '../../types';
import { connectionView } from '../../../../../test/fixtures/spending';
import { classifyReturnHint, classifyReturnOutcome } from './bank-return-state';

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

    it('prioriza sempre o estado real da API sobre os parâmetros da URL', () => {
        expect(classifyReturnOutcome(connectionView({ status: 'active', syncing: false }), 'error')).toBe('success');
        expect(classifyReturnOutcome(connectionView({ status: 'active', syncing: true }), 'cancelled')).toBe('syncing');
        expect(classifyReturnOutcome(connectionView({ status: 'expired' }), null)).toBe('expired');
        expect(classifyReturnOutcome(connectionView({ status: 'revoked' }), null)).toBe('revoked');
        expect(classifyReturnOutcome(connectionView({ status: 'needs_attention' }), null)).toBe('attention');
    });

    it('usa o sinal de cancelamento ou erro só quando a conexão ainda aguarda autorização', () => {
        const awaiting: ConnectionView = connectionView({ status: 'awaiting_authorization' });

        expect(classifyReturnOutcome(awaiting, 'cancelled')).toBe('cancelled');
        expect(classifyReturnOutcome(awaiting, 'error')).toBe('error');
        expect(classifyReturnOutcome(awaiting, null)).toBe('awaiting');
    });
});
