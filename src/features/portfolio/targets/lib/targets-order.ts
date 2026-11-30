import { buildOverviewViewModel, type ClassRow } from '../../overview/lib/overview-view-model';
import { sortByDistance } from '../../overview/components/class-target-bars';
import type { AssetClassView, Overview } from '../../types';
import { sortedClasses } from './targets-form';

export function targetsOrder(classes: readonly AssetClassView[], overview: Overview | undefined): readonly string[] {
    const bars: readonly string[] =
        overview === undefined || overview.empty
            ? []
            : sortByDistance(buildOverviewViewModel(overview).rows).map((row: ClassRow): string => row.classId);
    const known: ReadonlySet<string> = new Set<string>(bars);
    const rest: readonly string[] = sortedClasses(classes)
        .map((item: AssetClassView): string => item.id)
        .filter((id: string): boolean => !known.has(id));
    const existing: ReadonlySet<string> = new Set<string>(classes.map((item: AssetClassView): string => item.id));
    return [...bars.filter((id: string): boolean => existing.has(id)), ...rest];
}
