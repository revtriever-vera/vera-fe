import type { TFunction } from 'i18next';
import { ApiError } from '@/shared/lib/api/api-error';

export type InboxErrorKey =
    | 'errors.generic'
    | 'errors.itemNotFound'
    | 'errors.senderNotAccepted'
    | 'errors.nothingToRead'
    | 'errors.tooManyAttempts'
    | 'errors.alreadyConfirmed'
    | 'errors.notReady'
    | 'errors.currencyMismatch'
    | 'errors.senderNotAcceptable'
    | 'errors.senderNotFound'
    | 'errors.accountNotFound'
    | 'errors.forbidden'
    | 'errors.unavailable'
    | 'errors.validationFailed';

const ERROR_KEYS: Readonly<Record<string, InboxErrorKey>> = {
    'inbox.item_not_found': 'errors.itemNotFound',
    'inbox.sender_not_accepted': 'errors.senderNotAccepted',
    'inbox.nothing_to_read': 'errors.nothingToRead',
    'core.too_many_attempts': 'errors.tooManyAttempts',
    'inbox.item_already_confirmed': 'errors.alreadyConfirmed',
    'inbox.item_not_ready': 'errors.notReady',
    'imports.currency_mismatch': 'errors.currencyMismatch',
    'inbox.sender_not_acceptable': 'errors.senderNotAcceptable',
    'inbox.sender_not_found': 'errors.senderNotFound',
    'transactions.account_not_found': 'errors.accountNotFound',
    'members.forbidden_role': 'errors.forbidden',
    'inbox.receiving_unavailable': 'errors.unavailable',
    validation_failed: 'errors.validationFailed'
};

export const RECEIVING_UNAVAILABLE: string = 'inbox.receiving_unavailable';

export function isReceivingUnavailable(error: Error | null): boolean {
    return error instanceof ApiError && (error.problem.type === RECEIVING_UNAVAILABLE || error.problem.status === 404);
}

export function inboxErrorMessage(t: TFunction<'spendingInbox'>, error: unknown): string {
    if (!(error instanceof ApiError)) {
        return t('errors.generic');
    }
    return t(ERROR_KEYS[error.problem.type] ?? 'errors.generic');
}
