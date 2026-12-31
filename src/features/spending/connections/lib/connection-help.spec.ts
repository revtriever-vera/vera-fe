import { describe, expect, it } from 'vitest';
import { canReauthorizeStatus, canSyncStatus, connectionHelpKey, helpAction } from './connection-help';

describe('connectionHelpKey', () => {
    it.each([
        ['awaiting_authorization', null, 'banks.help.awaiting'],
        ['expired', 'authorization_expired', 'banks.help.expired'],
        ['needs_attention', 'login_error', 'banks.help.reconnect'],
        ['needs_attention', 'outdated', 'banks.help.reconnect'],
        ['needs_attention', null, 'banks.help.reconnect'],
        ['needs_attention', 'waiting_user_input', 'banks.help.confirm'],
        ['needs_attention', 'waiting_user_action', 'banks.help.confirm'],
        ['needs_attention', 'item_not_found', 'banks.help.reauthorize'],
        ['needs_attention', 'item_owner_mismatch', 'banks.help.ownerMismatch'],
        ['revoked', null, 'banks.help.revoked'],
        ['paused', null, 'banks.help.paused']
    ] as const)('%s com %s mostra %s', (status, reason, expected) => {
        expect(connectionHelpKey(status, reason)).toBe(expected);
    });

    it('não mostra ajuda para conexão ativa nem estado desconhecido', () => {
        expect(connectionHelpKey('active', null)).toBeNull();
        expect(connectionHelpKey('something_future', null)).toBeNull();
    });
});

describe('helpAction e capacidades por status', () => {
    it('mapeia cada ajuda para sua ação', () => {
        expect(helpAction('banks.help.awaiting')).toEqual({ kind: 'check', label: 'banks.checkStatus' });
        expect(helpAction('banks.help.expired')).toEqual({ kind: 'reauthorize', label: 'banks.reauthorize' });
        expect(helpAction('banks.help.reconnect')).toEqual({ kind: 'reauthorize', label: 'banks.reauthorize' });
        expect(helpAction('banks.help.confirm')).toEqual({ kind: 'reauthorize', label: 'banks.reauthorize' });
        expect(helpAction('banks.help.revoked')).toEqual({ kind: 'connect', label: 'banks.connectAgain' });
        expect(helpAction('banks.help.paused')).toEqual({ kind: 'none', label: null });
    });

    it('indica quais estados permitem reautorizar ou sincronizar', () => {
        expect(canReauthorizeStatus('expired', null)).toBe(true);
        expect(canReauthorizeStatus('needs_attention', 'login_error')).toBe(true);
        expect(canReauthorizeStatus('needs_attention', 'item_not_found')).toBe(false);
        expect(canReauthorizeStatus('revoked', null)).toBe(false);

        expect(canSyncStatus('active')).toBe(true);
        expect(canSyncStatus('needs_attention')).toBe(true);
        expect(canSyncStatus('awaiting_authorization')).toBe(false);
        expect(canSyncStatus('expired')).toBe(false);
    });
});
