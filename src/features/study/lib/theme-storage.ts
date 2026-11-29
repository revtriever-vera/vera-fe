const STORAGE_KEY: string = 'vera.study.theme';

export function readStoredTheme(): string | null {
    try {
        return window.localStorage.getItem(STORAGE_KEY);
    } catch {
        return null;
    }
}

export function writeStoredTheme(theme: string): void {
    try {
        window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
        return;
    }
}
