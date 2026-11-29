import type { paths } from '@/shared/lib/api/schema';

export type NetWorthOverview = paths['/net-worth']['get']['responses']['200']['content']['application/json'];
export type NetWorthItem = NetWorthOverview['items'][number];
export type NetWorthKind = NetWorthItem['kind'];
export type NetWorthSide = NetWorthItem['side'];
export type NetWorthItemDetail = paths['/net-worth/items/{id}']['get']['responses']['200']['content']['application/json'];
export type CreateNetWorthItemBody = paths['/net-worth/items']['post']['requestBody']['content']['application/json'];
export type AddNetWorthValueBody = paths['/net-worth/items/{id}/values']['post']['requestBody']['content']['application/json'];
export type NetWorthHistory = paths['/net-worth/history']['get']['responses']['200']['content']['application/json'];
export type NetWorthHistoryPoint = NetWorthHistory['points'][number];
export type NetWorthHistoryCurrent = NetWorthHistory['current'];
export type NetWorthChange = NetWorthHistoryPoint['added'][number];
export type UpdateNetWorthItemBody = paths['/net-worth/items/{id}']['patch']['requestBody']['content']['application/json'];
export type NetWorthSuggestedSeries = NetWorthItem['suggestedSeries'][number];
export type SeriesCadence = NetWorthSuggestedSeries['cadence'];
type RecurringOverview = paths['/spending/recurring']['get']['responses']['200']['content']['application/json'];
export type LinkableSeries = Pick<RecurringOverview['confirmed'][number], 'id' | 'name' | 'cadence' | 'typicalAmountMinor'>;

export const NET_WORTH_KIND = {
    fgts: 'fgts',
    realEstate: 'real_estate',
    vehicle: 'vehicle',
    pensionPgbl: 'pension_pgbl',
    pensionVgbl: 'pension_vgbl',
    otherAsset: 'other_asset',
    mortgage: 'mortgage',
    vehicleLoan: 'vehicle_loan',
    personalLoan: 'personal_loan',
    cardInstallments: 'card_installments',
    otherDebt: 'other_debt'
} as const satisfies Record<string, NetWorthKind>;

export const NET_WORTH_KINDS = [
    NET_WORTH_KIND.fgts,
    NET_WORTH_KIND.realEstate,
    NET_WORTH_KIND.vehicle,
    NET_WORTH_KIND.mortgage,
    NET_WORTH_KIND.vehicleLoan,
    NET_WORTH_KIND.personalLoan,
    NET_WORTH_KIND.cardInstallments,
    NET_WORTH_KIND.pensionPgbl,
    NET_WORTH_KIND.pensionVgbl,
    NET_WORTH_KIND.otherAsset,
    NET_WORTH_KIND.otherDebt
] as const satisfies readonly NetWorthKind[];

export const DEBT_KINDS: ReadonlySet<NetWorthKind> = new Set<NetWorthKind>([
    NET_WORTH_KIND.mortgage,
    NET_WORTH_KIND.vehicleLoan,
    NET_WORTH_KIND.personalLoan,
    NET_WORTH_KIND.cardInstallments,
    NET_WORTH_KIND.otherDebt
]);

export const NET_WORTH_SIDE = { asset: 'asset', debt: 'debt' } as const satisfies Record<string, NetWorthSide>;

export const FINANCING_OF: Partial<Readonly<Record<NetWorthKind, NetWorthKind>>> = {
    real_estate: NET_WORTH_KIND.mortgage,
    vehicle: NET_WORTH_KIND.vehicleLoan
};

export const NET_WORTH_INPUT_CURRENCY = 'BRL';

export const MAX_ITEM_NAME_LENGTH = 60;

export const MIN_INSTALLMENTS_LEFT = 1;

export const MAX_INSTALLMENTS_LEFT = 1200;

export const NO_SERIES = '';

export const HOLDER_WHOLE_ACCOUNT = 'all';

export interface NetWorthPerson {
    readonly userId: string;
    readonly name: string;
}
