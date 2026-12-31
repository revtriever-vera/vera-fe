import type { AccountView } from '../types';

export function isProviderName(name: string | null): boolean {
    return name !== null && /^(?:meu\s*)?pluggy$/i.test(name.trim());
}

export function accountInstitutionName(account: AccountView): string | null {
    return account.source === 'pluggy' && isProviderName(account.institutionName) ? null : account.institutionName;
}
