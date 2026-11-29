import { NET_WORTH_SIDE, type NetWorthItem } from '../types';

export interface NetWorthGroups {
    readonly assets: readonly NetWorthItem[];
    readonly debts: readonly NetWorthItem[];
    readonly ended: readonly NetWorthItem[];
}

export function groupItems(items: readonly NetWorthItem[]): NetWorthGroups {
    const active: readonly NetWorthItem[] = items.filter((item: NetWorthItem): boolean => item.endedOn === null);
    return {
        assets: active.filter((item: NetWorthItem): boolean => item.side === NET_WORTH_SIDE.asset),
        debts: active.filter((item: NetWorthItem): boolean => item.side === NET_WORTH_SIDE.debt),
        ended: items.filter((item: NetWorthItem): boolean => item.endedOn !== null)
    };
}
