import type { StudyMaterial } from '../types';

export function findMaterial(items: readonly StudyMaterial[], materialId: string | undefined): StudyMaterial | null {
    if (materialId === undefined) {
        return null;
    }
    return items.find((material: StudyMaterial): boolean => material.id === materialId) ?? null;
}
