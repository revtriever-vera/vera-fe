import { useState } from 'react';
import type { ThemeFilter, ThemeGroup } from '../types';
import { availableFilter } from './library-themes';
import { readStoredTheme, writeStoredTheme } from './theme-storage';

export interface ThemeFilterState {
    readonly filter: ThemeFilter;
    readonly choose: (next: ThemeFilter) => void;
}

export function useThemeFilter(groups: readonly ThemeGroup[]): ThemeFilterState {
    const [stored, setStored] = useState<string | null>(readStoredTheme);
    const choose = (next: ThemeFilter): void => {
        writeStoredTheme(next);
        setStored(next);
    };
    return { filter: availableFilter(groups, stored), choose };
}
