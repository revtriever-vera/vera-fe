import type { TFunction } from 'i18next';
import { isProviderName } from '../../lib/institution-name';

export function bankLabel(name: string | null, t: TFunction<'spendingConnections'>): string {
    return name === null || isProviderName(name) ? t('banks.unknownBank') : name;
}
