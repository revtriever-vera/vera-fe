import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatCurrency, formatCurrencyCompact } from '@/shared/lib/format/currency';
import { formatIsoDate } from '@/shared/lib/format/date';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { formatShareBps } from '../../lib/format-bps';
import { POINT_KIND, type EvolutionPoint } from '../types';

export interface EvolutionFormat {
    readonly money: (amountMinor: number) => string;
    readonly compact: (amountMinor: number) => string;
    readonly share: (bps: number) => string;
    readonly pointLabel: (point: EvolutionPoint) => string;
    readonly monthYear: (date: string) => string;
}

export function useEvolutionFormat(currency: string): EvolutionFormat {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const locale: SupportedLocale = useLocale();
    const monthYear = (date: string): string =>
        new Intl.DateTimeFormat(locale, { month: '2-digit', year: 'numeric', timeZone: 'UTC' }).format(
            new Date(`${date.slice(0, 10)}T00:00:00Z`)
        );
    return {
        money: (amountMinor: number): string => formatCurrency(amountMinor, currency, locale),
        compact: (amountMinor: number): string => formatCurrencyCompact(amountMinor, currency, locale),
        share: (bps: number): string => formatShareBps(bps, locale, 0),
        pointLabel: (point: EvolutionPoint): string =>
            point.kind === POINT_KIND.today ? t('point.today') : formatIsoDate(point.date, locale),
        monthYear
    };
}
