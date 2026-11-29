import type { TFunction } from 'i18next';
import type { NetWorthItem } from '../types';

export function itemName(t: TFunction<'netWorth'>, item: Pick<NetWorthItem, 'name' | 'kind'>): string {
    return item.name ?? t(`kinds.${item.kind}`);
}
