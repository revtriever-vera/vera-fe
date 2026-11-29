import type { TFunction } from 'i18next';
import { formatCurrency } from '@/shared/lib/format/currency';
import type { SupportedLocale } from '@/shared/lib/locale';
import { NET_WORTH_INPUT_CURRENCY, type LinkableSeries } from '../types';

export type CadenceKey =
    | 'cadence.weekly'
    | 'cadence.biweekly'
    | 'cadence.monthly'
    | 'cadence.bimonthly'
    | 'cadence.quarterly'
    | 'cadence.semiannual'
    | 'cadence.annual'
    | 'cadence.regular';

const CADENCE_KEYS: Readonly<Record<string, CadenceKey>> = {
    weekly: 'cadence.weekly',
    biweekly: 'cadence.biweekly',
    monthly: 'cadence.monthly',
    bimonthly: 'cadence.bimonthly',
    quarterly: 'cadence.quarterly',
    semiannual: 'cadence.semiannual',
    annual: 'cadence.annual'
};

export function cadenceKey(cadence: string): CadenceKey {
    return CADENCE_KEYS[cadence] ?? 'cadence.regular';
}

export function seriesLabel(t: TFunction<'netWorth'>, series: LinkableSeries, locale: SupportedLocale): string {
    return t('form.seriesOption', {
        name: series.name,
        amount: formatCurrency(series.typicalAmountMinor, NET_WORTH_INPUT_CURRENCY, locale),
        cadence: t(cadenceKey(series.cadence))
    });
}
