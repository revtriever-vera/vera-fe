import { useState } from 'react';

const STORAGE_KEY: string = 'vera.netWorth.dismissedSeries';

function pairKey(itemId: string, seriesId: string): string {
    return `${itemId}:${seriesId}`;
}

function isText(value: unknown): value is string {
    return typeof value === 'string';
}

export function readDismissed(): ReadonlySet<string> {
    try {
        const raw: string | null = window.localStorage.getItem(STORAGE_KEY);
        const parsed: unknown = raw === null ? [] : JSON.parse(raw);
        return new Set<string>(Array.isArray(parsed) ? parsed.filter(isText) : []);
    } catch {
        return new Set<string>();
    }
}

function writeDismissed(keys: ReadonlySet<string>): void {
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...keys]));
    } catch {
        return;
    }
}

export interface DismissedSuggestions {
    readonly isDismissed: (itemId: string, seriesId: string) => boolean;
    readonly dismiss: (itemId: string, seriesId: string) => void;
}

export function useDismissedSuggestions(): DismissedSuggestions {
    const [keys, setKeys] = useState<ReadonlySet<string>>(readDismissed);
    return {
        isDismissed: (itemId: string, seriesId: string): boolean => keys.has(pairKey(itemId, seriesId)),
        dismiss: (itemId: string, seriesId: string): void => {
            const next: Set<string> = new Set<string>([...readDismissed(), pairKey(itemId, seriesId)]);
            writeDismissed(next);
            setKeys(next);
        }
    };
}
