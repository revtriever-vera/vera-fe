import { TRANSACTION_SOURCE, type TransactionView } from '../../types';

export function isManualTransaction(transaction: Pick<TransactionView, 'source'>): boolean {
    return transaction.source === TRANSACTION_SOURCE.manual;
}

export function canDeleteTransaction(transaction: Pick<TransactionView, 'source'>, canEdit: boolean): boolean {
    return canEdit && isManualTransaction(transaction);
}
