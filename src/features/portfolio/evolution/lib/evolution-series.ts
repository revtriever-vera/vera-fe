import { CLASS_COLOR_KEYS, type ClassColorKey } from '../../types';
import type { ClassValue, Evolution, EvolutionClass, EvolutionPoint } from '../types';

export const NO_CLASS: string = 'none';

export interface ClassSeries {
    readonly key: string;
    readonly classId: string | null;
    readonly systemKey: string | null;
    readonly name: string | null;
    readonly colorKey: ClassColorKey | null;
}

const COLOR_KEYS: ReadonlySet<string> = new Set<string>(CLASS_COLOR_KEYS);

function isColorKey(value: string): value is ClassColorKey {
    return COLOR_KEYS.has(value);
}

export function seriesKey(classId: string | null): string {
    return classId ?? NO_CLASS;
}

function hasUnclassified(points: readonly EvolutionPoint[]): boolean {
    return points.some((point: EvolutionPoint): boolean =>
        point.byClass.some((value: ClassValue): boolean => value.classId === null && value.valueMinor !== 0)
    );
}

export function classSeries(evolution: Evolution): readonly ClassSeries[] {
    const known: ClassSeries[] = evolution.classes.map((item: EvolutionClass): ClassSeries => ({
        key: item.classId,
        classId: item.classId,
        systemKey: item.systemKey,
        name: item.name,
        colorKey: isColorKey(item.colorKey) ? item.colorKey : 'c12'
    }));
    if (!hasUnclassified(evolution.points)) {
        return known;
    }
    return [...known, { key: NO_CLASS, classId: null, systemKey: null, name: null, colorKey: null }];
}

export function valuesByClass(point: EvolutionPoint): ReadonlyMap<string, ClassValue> {
    return new Map<string, ClassValue>(point.byClass.map((value: ClassValue): [string, ClassValue] => [seriesKey(value.classId), value]));
}

export function isEstimated(point: EvolutionPoint): boolean {
    return point.quality.estimatedShareBps > 0;
}
