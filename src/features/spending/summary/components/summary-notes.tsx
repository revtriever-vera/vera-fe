import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import type { MonthlySummary } from '../../types';

export interface SummaryNotesProps {
    readonly summary: MonthlySummary;
}

export function SummaryNotes({ summary }: SummaryNotesProps): ReactElement | null {
    const { t }: UseTranslationResponse<'spendingSummary', undefined> = useTranslation('spendingSummary');
    const locale: SupportedLocale = useLocale();
    if (summary.uncategorizedInflowMinor <= 0 && summary.excludedCurrencyCount <= 0) {
        return null;
    }
    return (
        <div className="flex flex-col gap-2">
            {summary.uncategorizedInflowMinor > 0 ? (
                <p className="text-sm text-content-muted">
                    {t('notes.uncategorizedInflow', {
                        amount: formatCurrency(summary.uncategorizedInflowMinor, summary.currency, locale)
                    })}
                </p>
            ) : null}
            {summary.excludedCurrencyCount > 0 ? (
                <p className="text-sm text-content-muted">{t('notes.excludedCurrency', { count: summary.excludedCurrencyCount })}</p>
            ) : null}
        </div>
    );
}
