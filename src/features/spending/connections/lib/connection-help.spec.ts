import { describe, expect, it } from 'vitest';
import { canReauthorizeConnection, canSyncStatus, connectionHelpKey, helpAction, type ConnectionHelpSubject } from './connection-help';

function subject(overrides: Partial<ConnectionHelpSubject> = {}): ConnectionHelpSubject {
    return {
        status: 'active',
        statusReason: null,
        lastSuccessAt: '2026-10-01T12:00:00.000Z',
        accounts: [{ accountId: 'acc-1' }],
        ...overrides
    };
}

describe('connectionHelpKey', () => {
    it.each([
        [subject({ status: 'awaiting_authorization', statusReason: null, lastSuccessAt: null, accounts: [] }), 'banks.help.awaiting'],
        [subject({ status: 'expired', statusReason: 'authorization_expired' }), 'banks.help.expired'],
        [
            subject({ status: 'expired', statusReason: 'authorization_expired', lastSuccessAt: null, accounts: [] }),
            'banks.help.expiredUnfinished'
        ],
        [subject({ status: 'expired', statusReason: null, lastSuccessAt: null, accounts: [{ accountId: 'acc-1' }] }), 'banks.help.expired'],
        [subject({ status: 'expired', statusReason: null, accounts: [] }), 'banks.help.expired'],
        [subject({ status: 'needs_attention', statusReason: 'login_error' }), 'banks.help.reconnect'],
        [subject({ status: 'needs_attention', statusReason: 'outdated' }), 'banks.help.reconnect'],
        [subject({ status: 'needs_attention', statusReason: null }), 'banks.help.reconnect'],
        [subject({ status: 'needs_attention', statusReason: 'waiting_user_input' }), 'banks.help.confirm'],
        [subject({ status: 'needs_attention', statusReason: 'waiting_user_action' }), 'banks.help.confirm'],
        [subject({ status: 'needs_attention', statusReason: 'item_not_found' }), 'banks.help.reauthorize'],
        [subject({ status: 'needs_attention', statusReason: 'item_owner_mismatch' }), 'banks.help.ownerMismatch'],
        [subject({ status: 'revoked', statusReason: null }), 'banks.help.revoked'],
        [subject({ status: 'paused', statusReason: null }), 'banks.help.paused']
    ] as const)('mapeia conexão para %s', (connection, expected) => {
        expect(connectionHelpKey(connection)).toBe(expected);
    });

    it('não mostra ajuda para conexão ativa nem estado desconhecido', () => {
        expect(connectionHelpKey(subject({ status: 'active' }))).toBeNull();
        expect(connectionHelpKey(subject({ status: 'something_future' }))).toBeNull();
    });
});

describe('helpAction e capacidades por conexão', () => {
    it('mapeia cada ajuda para sua ação', () => {
        expect(helpAction('banks.help.awaiting')).toEqual({ kind: 'check', label: 'banks.checkStatus' });
        expect(helpAction('banks.help.expired')).toEqual({ kind: 'reauthorize', label: 'banks.reauthorize' });
        expect(helpAction('banks.help.expiredUnfinished')).toEqual({ kind: 'connect', label: 'banks.connectAgain' });
        expect(helpAction('banks.help.reconnect')).toEqual({ kind: 'reauthorize', label: 'banks.reauthorize' });
        expect(helpAction('banks.help.confirm')).toEqual({ kind: 'reauthorize', label: 'banks.reauthorize' });
        expect(helpAction('banks.help.revoked')).toEqual({ kind: 'connect', label: 'banks.connectAgain' });
        expect(helpAction('banks.help.paused')).toEqual({ kind: 'none', label: null });
    });

    it('indica quais conexões permitem reautorizar ou sincronizar', () => {
        expect(canReauthorizeConnection(subject({ status: 'expired' }))).toBe(true);
        expect(canReauthorizeConnection(subject({ status: 'expired', lastSuccessAt: null }))).toBe(true);
        expect(canReauthorizeConnection(subject({ status: 'expired', accounts: [] }))).toBe(true);
        expect(canReauthorizeConnection(subject({ status: 'expired', lastSuccessAt: null, accounts: [] }))).toBe(false);
        expect(canReauthorizeConnection(subject({ status: 'needs_attention', statusReason: 'login_error' }))).toBe(true);
        expect(canReauthorizeConnection(subject({ status: 'needs_attention', statusReason: 'item_not_found' }))).toBe(false);
        expect(canReauthorizeConnection(subject({ status: 'revoked' }))).toBe(false);

        expect(canSyncStatus('active')).toBe(true);
        expect(canSyncStatus('needs_attention')).toBe(true);
        expect(canSyncStatus('awaiting_authorization')).toBe(false);
        expect(canSyncStatus('expired')).toBe(false);
    });
});
