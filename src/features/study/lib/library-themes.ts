import { ALL_THEMES, type StudyMaterial, type StudyTheme, type ThemeFilter, type ThemeGroup } from '../types';

export function groupByTheme(items: readonly StudyMaterial[]): readonly ThemeGroup[] {
    const groups: Map<StudyTheme, StudyMaterial[]> = new Map<StudyTheme, StudyMaterial[]>();
    for (const material of items) {
        groups.set(material.theme, [...(groups.get(material.theme) ?? []), material]);
    }
    return [...groups].map(([theme, materials]: [StudyTheme, StudyMaterial[]]): ThemeGroup => ({ theme, items: materials }));
}

export function visibleGroups(groups: readonly ThemeGroup[], filter: ThemeFilter): readonly ThemeGroup[] {
    if (filter === ALL_THEMES) {
        return groups;
    }
    return groups.filter((group: ThemeGroup): boolean => group.theme === filter);
}

export function availableFilter(groups: readonly ThemeGroup[], stored: string | null): ThemeFilter {
    const match: ThemeGroup | undefined = groups.find((group: ThemeGroup): boolean => group.theme === stored);
    return match === undefined ? ALL_THEMES : match.theme;
}
