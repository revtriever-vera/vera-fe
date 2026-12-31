import type { ConnectionView } from '../../types';
import type { BankReturnSearch } from '../schemas/bank-return-search.schema';
import { CONNECTION_STATUS } from '../types';

export type ReturnHint = 'cancelled' | 'error' | null;

export type ConnectionPhase = 'ready' | 'syncing' | 'sync_failed' | 'awaiting' | 'expired' | 'attention' | 'revoked';

const CANCEL_VALUES: ReadonlySet<string> = new Set<string>(['cancelled', 'canceled', 'user_cancelled', 'user_canceled', 'access_denied']);

export function classifyReturnHint(search: BankReturnSearch): ReturnHint {
    if (search.cancelled === true || search.canceled === true) {
        return 'cancelled';
    }
    const status: string = (search.status ?? '').toLowerCase();
    const error: string = (search.error ?? '').toLowerCase();
    if (CANCEL_VALUES.has(status) || CANCEL_VALUES.has(error)) {
        return 'cancelled';
    }
    if (error !== '' || status === 'error' || status === 'failed') {
        return 'error';
    }
    return null;
}

function classifyActivePhase(connection: ConnectionView): ConnectionPhase {
    if (connection.syncing) {
        return 'syncing';
    }
    if (connection.lastSuccessAt !== null) {
        return 'ready';
    }
    if (connection.lastRun?.status === 'failed') {
        return 'sync_failed';
    }
    return 'syncing';
}

export function classifyConnectionPhase(connection: ConnectionView): ConnectionPhase {
    if (connection.status === CONNECTION_STATUS.active) {
        return classifyActivePhase(connection);
    }
    if (connection.status === CONNECTION_STATUS.awaitingAuthorization) {
        return 'awaiting';
    }
    if (connection.status === CONNECTION_STATUS.expired) {
        return 'expired';
    }
    if (connection.status === CONNECTION_STATUS.revoked) {
        return 'revoked';
    }
    return 'attention';
}
