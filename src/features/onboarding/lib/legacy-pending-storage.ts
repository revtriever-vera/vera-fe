const LEGACY_PREFIXES: readonly string[] = ['vera.onboarding.pending-resolved', 'vera.onboarding.pending-dismissed'];

function isLegacy(key: string): boolean {
    return LEGACY_PREFIXES.some((prefix: string): boolean => key.startsWith(prefix));
}

export function clearLegacyPendingStorage(): void {
    try {
        const storage: Storage = window.localStorage;
        const keys: string[] = Array.from({ length: storage.length }, (_: unknown, index: number): string => storage.key(index) ?? '');
        keys.filter(isLegacy).forEach((key: string): void => {
            storage.removeItem(key);
        });
    } catch {
        return;
    }
}
