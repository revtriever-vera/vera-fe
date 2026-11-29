import type { ExplainTopic, StudyClassKey, StudyTrigger } from '@/shared/lib/explain/explain-topic.types';
import { EXPLAIN_LIMIT, type StudyMaterial } from '../types';

function hasClass(material: StudyMaterial, classKey: StudyClassKey | null): boolean {
    return classKey !== null && material.classKeys.includes(classKey);
}

function hasTrigger(material: StudyMaterial, trigger: StudyTrigger): boolean {
    return material.triggers.includes(trigger);
}

function matchesTopic(material: StudyMaterial, topic: ExplainTopic): boolean {
    if (topic.trigger !== null) {
        return hasTrigger(material, topic.trigger);
    }
    return hasClass(material, topic.classKey);
}

export function pickMaterials(items: readonly StudyMaterial[], topic: ExplainTopic): readonly StudyMaterial[] {
    const rank = (material: StudyMaterial): number => (hasClass(material, topic.classKey) ? 0 : 1);
    return items
        .filter((material: StudyMaterial): boolean => matchesTopic(material, topic))
        .sort((left: StudyMaterial, right: StudyMaterial): number => rank(left) - rank(right))
        .slice(0, EXPLAIN_LIMIT);
}
