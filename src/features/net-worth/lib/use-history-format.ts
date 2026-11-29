import type { TFunction } from 'i18next';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatCurrency, formatCurrencyCompact } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import type { NetWorthChange } from '../types';
import { itemName } from './item-name';
import type { EvolutionRow } from './net-worth-evolution';

export interface HistoryFormat {
    readonly money: (amountMinor: number) => string;
    readonly compact: (amountMinor: number) => string;
    readonly month: (month: string) => string;
    readonly rowLabel: (row: EvolutionRow) => string;
    readonly changes: (row: EvolutionRow) => readonly string[];
    readonly valueText: (row: EvolutionRow) => string;
}

function changeLabels(t: TFunction<'netWorth'>, row: EvolutionRow): readonly string[] {
    const name = (change: NetWorthChange): string => itemName(t, change);
    return [
        ...row.added.map((change: NetWorthChange): string => t('evolution.added', { name: name(change) })),
        ...row.ended.map((change: NetWorthChange): string => t('evolution.ended', { name: name(change) }))
    ];
}

export function useHistoryFormat(currency: string): HistoryFormat {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const locale: SupportedLocale = useLocale();
    const money = (amountMinor: number): string => formatCurrency(amountMinor, currency, locale);
    const month = (value: string): string =>
        new Intl.DateTimeFormat(locale, { month: '2-digit', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}-01T00:00:00Z`));
    const rowLabel = (row: EvolutionRow): string => (row.month === null ? t('evolution.today') : month(row.month));
    const changes = (row: EvolutionRow): readonly string[] => changeLabels(t, row);
    const valueText = (row: EvolutionRow): string => {
        const value: string = row.netMinor === null ? t('evolution.gap') : money(row.netMinor);
        const labels: readonly string[] = changes(row);
        if (labels.length === 0) {
            return t('evolution.valueText', { month: rowLabel(row), value });
        }
        const list: string = new Intl.ListFormat(locale, { type: 'unit' }).format(labels);
        return t('evolution.valueTextChanges', { month: rowLabel(row), value, changes: list });
    };
    return {
        money,
        compact: (amountMinor: number): string => formatCurrencyCompact(amountMinor, currency, locale),
        month,
        rowLabel,
        changes,
        valueText
    };
}
