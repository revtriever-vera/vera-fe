import { env } from '@/shared/config/env';
import { institutionLogoSrc } from '../../lib/institution-logo-src';
import type { AccountView } from '../../types';

export interface AccountCandidate {
    readonly id: string;
    readonly name: string;
    readonly kind: string;
    readonly institutionName: string | null;
    readonly numberLast4: string | null;
    readonly currency: string;
    readonly institutionLogoUrl: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

function nullableString(value: unknown): string | null {
    return typeof value === 'string' ? value : null;
}

function parseCandidate(value: unknown): AccountCandidate | null {
    if (!isRecord(value)) {
        return null;
    }
    const id: unknown = value['id'];
    const name: unknown = value['name'];
    const kind: unknown = value['kind'];
    if (typeof id !== 'string' || typeof name !== 'string' || typeof kind !== 'string') {
        return null;
    }
    return {
        id,
        name,
        kind,
        institutionName: nullableString(value['institutionName']),
        numberLast4: nullableString(value['numberLast4']),
        currency: nullableString(value['currency']) ?? 'BRL',
        institutionLogoUrl: officialLogoUrl(nullableString(value['institutionLogoUrl']))
    };
}

export function officialLogoUrl(logoUrl: string | null | undefined): string | null {
    if (logoUrl === null || logoUrl === undefined) {
        return null;
    }
    return institutionLogoSrc(logoUrl, env.VITE_API_URL) === null ? null : logoUrl;
}

export function parseAccountCandidates(meta: Record<string, unknown> | undefined): readonly AccountCandidate[] {
    const raw: unknown = meta?.['candidates'];
    if (!Array.isArray(raw)) {
        return [];
    }
    return raw.flatMap((item: unknown): readonly AccountCandidate[] => {
        const parsed: AccountCandidate | null = parseCandidate(item);
        return parsed === null ? [] : [parsed];
    });
}

export function accountsByIdMap(accounts: readonly AccountView[]): ReadonlyMap<string, AccountView> {
    const map: Map<string, AccountView> = new Map();
    for (const account of accounts) {
        map.set(account.id, account);
    }
    return map;
}

export function withOfficialLogos(
    candidates: readonly AccountCandidate[],
    accountsById: ReadonlyMap<string, AccountView>
): readonly AccountCandidate[] {
    return candidates.map((candidate: AccountCandidate): AccountCandidate => {
        const known: AccountView | undefined = accountsById.get(candidate.id);
        return {
            ...candidate,
            institutionLogoUrl: officialLogoUrl(known?.institutionLogoUrl ?? candidate.institutionLogoUrl)
        };
    });
}

export function accountsAsCandidates(accounts: readonly AccountView[]): readonly AccountCandidate[] {
    return accounts.map((account: AccountView): AccountCandidate => ({
        id: account.id,
        name: account.name,
        kind: account.kind,
        institutionName: account.institutionName,
        numberLast4: account.numberLast4,
        currency: account.currency,
        institutionLogoUrl: officialLogoUrl(account.institutionLogoUrl)
    }));
}
