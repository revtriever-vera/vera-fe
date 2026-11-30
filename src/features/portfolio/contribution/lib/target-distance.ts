import { toClassColorKey } from '../../lib/class-color';
import type { AssetClassView, ClassColorKey, Overview, OverviewClass } from '../../types';
import { sortedClasses } from '../../targets/lib/targets-form';

export interface TargetDistance {
    readonly shareBps: number;
    readonly deviationBps: number;
    readonly gapMinor: number;
}

export interface TargetDistanceRow {
    readonly classId: string;
    readonly systemKey: string | null;
    readonly name: string | null;
    readonly colorKey: ClassColorKey;
    readonly targetBps: number;
    readonly distance: TargetDistance | null;
}

function targetOnlyRow(item: AssetClassView): TargetDistanceRow {
    return {
        classId: item.id,
        systemKey: item.systemKey,
        name: item.name,
        colorKey: toClassColorKey(item.colorKey),
        targetBps: item.targetBps,
        distance: null
    };
}

function overviewRow(item: OverviewClass): TargetDistanceRow {
    return {
        classId: item.classId,
        systemKey: item.systemKey,
        name: item.name,
        colorKey: toClassColorKey(item.colorKey),
        targetBps: item.targetBps,
        distance: { shareBps: item.shareBps, deviationBps: item.deviationBps, gapMinor: item.gapMinor }
    };
}

function relevant(row: TargetDistanceRow): boolean {
    return row.targetBps > 0 || (row.distance?.shareBps ?? 0) > 0;
}

function byDistance(a: TargetDistanceRow, b: TargetDistanceRow): number {
    return Math.abs(b.distance?.deviationBps ?? 0) - Math.abs(a.distance?.deviationBps ?? 0);
}

export function targetDistanceRows(classes: readonly AssetClassView[], overview: Overview | undefined): readonly TargetDistanceRow[] {
    if (overview === undefined || overview.empty) {
        return sortedClasses(classes).map(targetOnlyRow).filter(relevant);
    }
    return overview.classes.map(overviewRow).filter(relevant).sort(byDistance);
}
