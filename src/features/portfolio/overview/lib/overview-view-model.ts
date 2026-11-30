import { toClassColorKey } from '../../lib/class-color';
import type { ClassColorKey, DeviationStatus, Overview, OverviewClass } from '../../types';

export interface ClassRow {
    readonly classId: string;
    readonly systemKey: string | null;
    readonly name: string | null;
    readonly colorKey: ClassColorKey;
    readonly valueMinor: number;
    readonly targetValueMinor: number;
    readonly shareBps: number;
    readonly targetBps: number;
    readonly deviationBps: number;
    readonly status: DeviationStatus;
    readonly gapMinor: number;
    readonly dimmed: boolean;
}

export interface OverviewViewModel {
    readonly rows: readonly ClassRow[];
}

function toRow(item: OverviewClass): ClassRow {
    return {
        classId: item.classId,
        systemKey: item.systemKey,
        name: item.name,
        colorKey: toClassColorKey(item.colorKey),
        valueMinor: item.valueMinor,
        targetValueMinor: item.valueMinor + item.gapMinor,
        shareBps: item.shareBps,
        targetBps: item.targetBps,
        deviationBps: item.deviationBps,
        status: item.status,
        gapMinor: item.gapMinor,
        dimmed: item.valueMinor === 0 && item.targetBps === 0
    };
}

export function buildOverviewViewModel(overview: Overview): OverviewViewModel {
    return { rows: overview.classes.map(toRow) };
}
