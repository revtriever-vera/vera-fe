import type { TFunction } from 'i18next';
import { isProviderName } from '../../lib/institution-name';
import type { AccountView } from '../../types';
import type { RecurringSeriesView } from '../types';

export type RecurringAccount = Pick<RecurringSeriesView, 'accountId' | 'accountName' | 'institutionName'>;

export function accountText(
    account: RecurringAccount,
    t: TFunction<'spendingRecurring'>,
    onCard: boolean = false,
    source?: AccountView['source']
): string {
    const { institutionName, accountName } = account;
    const provider: boolean = source !== 'file' && isProviderName(institutionName);
    if (onCard) {
        return t('calendar.onCard', { name: provider ? accountName : (institutionName ?? accountName) });
    }
    if (institutionName === null) {
        return accountName;
    }
    return `${provider ? t('unknownBank') : institutionName} · ${accountName}`;
}
