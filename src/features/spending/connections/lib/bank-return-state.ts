import type { ConnectionView } from '../../types';
import type { BankReturnSearch } from '../schemas/bank-return-search.schema';
import { CONNECTION_STATUS } from '../types';

export type ReturnHint = 'cancelled' | 'error' | null;

export type BankReturnOutcome = 'success' | 'syncing' | 'awaiting' | 'cancelled' | 'error' | 'expired' | 'attention' | 'revoked';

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

export function classifyReturnOutcome(connection: ConnectionView, hint: ReturnHint): BankReturnOutcome {
    if (connection.status === CONNECTION_STATUS.active) {
        return connection.syncing ? 'syncing' : 'success';
    }
    if (connection.status === CONNECTION_STATUS.expired) {
        return 'expired';
    }
    if (connection.status === CONNECTION_STATUS.revoked) {
        return 'revoked';
    }
    if (connection.status === CONNECTION_STATUS.awaitingAuthorization) {
        if (hint === 'cancelled') {
            return 'cancelled';
        }
        if (hint === 'error') {
            return 'error';
        }
        return 'awaiting';
    }
    return 'attention';
}
