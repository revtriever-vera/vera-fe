import { CONNECTION_STATUS, type ConnectionStatus, type SpendingConnectionsKey } from '../types';

export type HelpKey =
    | 'banks.help.awaiting'
    | 'banks.help.expired'
    | 'banks.help.reconnect'
    | 'banks.help.confirm'
    | 'banks.help.reauthorize'
    | 'banks.help.ownerMismatch'
    | 'banks.help.revoked'
    | 'banks.help.paused';

export type HelpActionKind = 'reauthorize' | 'check' | 'connect' | 'none';

export interface HelpAction {
    readonly kind: HelpActionKind;
    readonly label: SpendingConnectionsKey | null;
}

const ATTENTION_HELP: Readonly<Record<string, HelpKey>> = {
    waiting_user_input: 'banks.help.confirm',
    waiting_user_action: 'banks.help.confirm',
    item_not_found: 'banks.help.reauthorize',
    item_owner_mismatch: 'banks.help.ownerMismatch'
};

const ACTIONS: Readonly<Record<HelpKey, HelpAction>> = {
    'banks.help.awaiting': { kind: 'check', label: 'banks.checkStatus' },
    'banks.help.expired': { kind: 'reauthorize', label: 'banks.reauthorize' },
    'banks.help.reconnect': { kind: 'reauthorize', label: 'banks.reauthorize' },
    'banks.help.confirm': { kind: 'reauthorize', label: 'banks.reauthorize' },
    'banks.help.reauthorize': { kind: 'connect', label: 'banks.connectAgain' },
    'banks.help.ownerMismatch': { kind: 'connect', label: 'banks.connectAgain' },
    'banks.help.revoked': { kind: 'connect', label: 'banks.connectAgain' },
    'banks.help.paused': { kind: 'none', label: null }
};

export function connectionHelpKey(status: ConnectionStatus | (string & {}), reason: string | null): HelpKey | null {
    if (status === CONNECTION_STATUS.awaitingAuthorization) {
        return 'banks.help.awaiting';
    }
    if (status === CONNECTION_STATUS.expired) {
        return 'banks.help.expired';
    }
    if (status === CONNECTION_STATUS.paused) {
        return 'banks.help.paused';
    }
    if (status === CONNECTION_STATUS.revoked) {
        return 'banks.help.revoked';
    }
    if (status === CONNECTION_STATUS.needsAttention) {
        return ATTENTION_HELP[reason ?? ''] ?? 'banks.help.reconnect';
    }
    return null;
}

export function helpAction(key: HelpKey): HelpAction {
    return ACTIONS[key];
}

export function canReauthorizeStatus(status: ConnectionStatus | (string & {}), reason: string | null): boolean {
    if (status === CONNECTION_STATUS.expired) {
        return true;
    }
    if (status === CONNECTION_STATUS.needsAttention) {
        return reason !== 'item_not_found' && reason !== 'item_owner_mismatch';
    }
    return false;
}

export function canSyncStatus(status: ConnectionStatus | (string & {})): boolean {
    return status === CONNECTION_STATUS.active || status === CONNECTION_STATUS.needsAttention;
}
