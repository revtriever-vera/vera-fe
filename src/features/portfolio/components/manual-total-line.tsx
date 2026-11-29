import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';

export interface ManualTotalLineProps {
    readonly amountMinor: number;
    readonly currency: string;
}

export function ManualTotalLine({ amountMinor, currency }: ManualTotalLineProps): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const locale: SupportedLocale = useLocale();
    if (amountMinor <= 0) {
        return null;
    }
    return (
        <p className="numeric text-xs text-content-muted">
            {t('manualPrice.includes', { amount: formatCurrency(amountMinor, currency, locale) })}
        </p>
    );
}
