import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useAccounts } from '../../api/use-accounts.query';
import { isProviderName } from '../../lib/institution-name';
import type { AccountView } from '../../types';
import { accountText, type RecurringAccount } from '../lib/account-text';

interface AccountLabelProps {
    readonly account: RecurringAccount;
    readonly onCard?: boolean;
}

function AmbiguousAccountLabel({ account, onCard }: AccountLabelProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingRecurring', undefined> = useTranslation('spendingRecurring');
    const { data } = useAccounts();
    const source: AccountView['source'] | undefined = data?.accounts.find(
        (item: AccountView): boolean => item.id === account.accountId
    )?.source;
    return <>{accountText(account, t, onCard, source)}</>;
}

export function RecurringAccountLabel(props: AccountLabelProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingRecurring', undefined> = useTranslation('spendingRecurring');
    if (isProviderName(props.account.institutionName)) {
        return <AmbiguousAccountLabel {...props} />;
    }
    return <>{accountText(props.account, t, props.onCard)}</>;
}
