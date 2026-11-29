import type { StudyMaterial, StudySuggestion } from '../types';

export function findMaterial(items: readonly StudyMaterial[], materialId: string | undefined): StudyMaterial | null {
    if (materialId === undefined) {
        return null;
    }
    return items.find((material: StudyMaterial): boolean => material.id === materialId) ?? null;
}

export function suggestionsWithout(items: readonly StudySuggestion[], focused: StudyMaterial | null): readonly StudySuggestion[] {
    if (focused === null) {
        return items;
    }
    return items.filter((suggestion: StudySuggestion): boolean => suggestion.material.id !== focused.id);
}
