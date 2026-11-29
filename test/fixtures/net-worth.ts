import type {
    NetWorthChange,
    NetWorthHistory,
    NetWorthHistoryPoint,
    NetWorthItem,
    NetWorthItemDetail,
    NetWorthOverview
} from '@/features/net-worth/types';

export const NET_WORTH_AS_OF: string = '2026-11-28';

export function netWorthItem(overrides: Partial<NetWorthItem> = {}): NetWorthItem {
    return {
        id: '00000000-0000-4000-8000-0000000000f1',
        kind: 'fgts',
        side: 'asset',
        name: null,
        valueMinor: 2500000,
        nativeValueMinor: 2500000,
        valueDate: '2026-11-20',
        stale: false,
        endedOn: null,
        holderUserId: null,
        ...overrides
    };
}

export function apartment(overrides: Partial<NetWorthItem> = {}): NetWorthItem {
    return netWorthItem({
        id: '00000000-0000-4000-8000-0000000000f2',
        kind: 'real_estate',
        name: 'Apartamento',
        valueMinor: 40000000,
        nativeValueMinor: 40000000,
        valueDate: '2026-10-01',
        ...overrides
    });
}

export function mortgage(overrides: Partial<NetWorthItem> = {}): NetWorthItem {
    return netWorthItem({
        id: '00000000-0000-4000-8000-0000000000f3',
        kind: 'mortgage',
        side: 'debt',
        valueMinor: 25000000,
        nativeValueMinor: 25000000,
        valueDate: '2026-11-10',
        ...overrides
    });
}

export function netWorthOverview(overrides: Partial<NetWorthOverview> = {}): NetWorthOverview {
    return {
        baseCurrency: 'BRL',
        asOf: NET_WORTH_AS_OF,
        netMinor: 4000000,
        assetsMinor: 0,
        debtsMinor: 0,
        investments: { included: true, valueMinor: 4000000, missingQuotes: 0 },
        missingRate: false,
        items: [],
        ...overrides
    };
}

export function overviewWith(items: readonly NetWorthItem[], investmentsMinor: number = 4000000): NetWorthOverview {
    const active: readonly NetWorthItem[] = items.filter((item: NetWorthItem): boolean => item.endedOn === null);
    const sum = (side: NetWorthItem['side']): number =>
        active
            .filter((item: NetWorthItem): boolean => item.side === side)
            .reduce((total: number, item: NetWorthItem): number => total + item.valueMinor, 0);
    const assetsMinor: number = sum('asset');
    const debtsMinor: number = sum('debt');
    return netWorthOverview({
        items: [...items],
        assetsMinor,
        debtsMinor,
        netMinor: investmentsMinor + assetsMinor - debtsMinor,
        investments: { included: true, valueMinor: investmentsMinor, missingQuotes: 0 }
    });
}

export function itemDetail(item: NetWorthItem): NetWorthItemDetail {
    return { ...item, values: [{ valueDate: item.valueDate, valueMinor: item.nativeValueMinor }] };
}

export function historyPoint(overrides: Partial<NetWorthHistoryPoint> = {}): NetWorthHistoryPoint {
    return {
        month: '2026-09',
        investmentsMinor: 4000000,
        investmentsEstimated: false,
        assetsMinor: 0,
        debtsMinor: 0,
        netMinor: 4000000,
        missingRate: false,
        added: [],
        ended: [],
        ...overrides
    };
}

export function historyChange(overrides: Partial<NetWorthChange> = {}): NetWorthChange {
    return {
        itemId: '00000000-0000-4000-8000-0000000000f2',
        kind: 'real_estate',
        side: 'asset',
        name: 'Apartamento',
        valueMinor: 40000000,
        ...overrides
    };
}

export function netWorthHistory(overrides: Partial<NetWorthHistory> = {}): NetWorthHistory {
    return {
        baseCurrency: 'BRL',
        points: [],
        current: {
            asOf: NET_WORTH_AS_OF,
            investmentsMinor: 4000000,
            investmentsEstimated: false,
            assetsMinor: 0,
            debtsMinor: 0,
            netMinor: 4000000,
            missingRate: false,
            added: [],
            ended: []
        },
        ...overrides
    };
}
