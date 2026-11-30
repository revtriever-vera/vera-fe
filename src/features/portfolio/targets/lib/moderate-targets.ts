import { SYSTEM_CLASS_KEYS, type AssetClassView } from '../../types';
import type { ClassTargetValue, ClassTargetsFormValues } from '../schemas/class-targets.schema';
import { sortedClasses } from './targets-form';

const MODERATE_BPS: Readonly<Record<string, number>> = {
    [SYSTEM_CLASS_KEYS.fixedIncomePost]: 2000,
    [SYSTEM_CLASS_KEYS.fixedIncomePre]: 800,
    [SYSTEM_CLASS_KEYS.fixedIncomeIpca]: 1200,
    [SYSTEM_CLASS_KEYS.stocksBr]: 1500,
    [SYSTEM_CLASS_KEYS.fii]: 700,
    [SYSTEM_CLASS_KEYS.stocksUs]: 2500,
    [SYSTEM_CLASS_KEYS.reits]: 800,
    [SYSTEM_CLASS_KEYS.crypto]: 500
};

function moderateOf(item: AssetClassView): number {
    const keys: ReadonlySet<string> = new Set<string>([...(item.systemKey === null ? [] : [item.systemKey]), ...item.aliasKeys]);
    return [...keys].reduce((sum: number, key: string): number => sum + (MODERATE_BPS[key] ?? 0), 0);
}

export function hasNoTargets(classes: readonly AssetClassView[]): boolean {
    return classes.every((item: AssetClassView): boolean => item.targetBps === 0);
}

export function moderateFormValues(classes: readonly AssetClassView[]): ClassTargetsFormValues {
    return {
        targets: sortedClasses(classes).map((item: AssetClassView): ClassTargetValue => ({ classId: item.id, targetBps: moderateOf(item) }))
    };
}
