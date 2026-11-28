export const RESOLVED_PENDING_KEY: string = 'vera.onboarding.pending-resolved';

function storageKey(companyId: string): string {
    return `${RESOLVED_PENDING_KEY}.${companyId}`;
}

function parseKeys(raw: string | null): readonly string[] {
    if (raw === null) {
        return [];
    }
    try {
        const parsed: unknown = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.filter((item: unknown): item is string => typeof item === 'string') : [];
    } catch {
        return [];
    }
}

export function readResolved(companyId: string): readonly string[] {
    try {
        return parseKeys(window.localStorage.getItem(storageKey(companyId)));
    } catch {
        return [];
    }
}

export function writeResolved(companyId: string, keys: readonly string[]): void {
    try {
        window.localStorage.setItem(storageKey(companyId), JSON.stringify(keys));
    } catch {
        return;
    }
}
