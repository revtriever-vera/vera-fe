import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { FlexibilityToggle, type FlexibilityTarget } from '../../components/flexibility-toggle';
import { formatDeltaBps } from '../../lib/format-bps';
import { useCategoryLabel, type CategoryLabel } from '../../lib/use-category-label';
import { CATEGORY_KIND, FLEXIBILITY, type SummaryCategoryRow } from '../../types';
import { BAR_FILL } from '../lib/bar-colors';
import { widthPercent } from '../lib/bar-scale';
import { shouldHighlight } from '../lib/delta-highlight';
import { BAR_CHIP, BarRowShell } from './bar-row-shell';
import { BarTooltip } from './bar-tooltip';

export interface SpendingBarRowProps {
    readonly row: SummaryCategoryRow;
    readonly scale: number;
    readonly month: string;
    readonly currency: string;
    readonly averageMonths: number;
}

function DeltaChip({ row }: { readonly row: SummaryCategoryRow }): ReactElement | null {
    const { t }: UseTranslationResponse<'spendingSummary', undefined> = useTranslation('spendingSummary');
    const locale: SupportedLocale = useLocale();
    if (row.isNew) {
        return <span className={BAR_CHIP}>{t('bars.new')}</span>;
    }
    if (row.deltaBps === null || !shouldHighlight(row)) {
        return null;
    }
    return <span className={BAR_CHIP}>{formatDeltaBps(row.deltaBps, locale)}</span>;
}

function useTrackLabel(row: SummaryCategoryRow, currency: string): string {
    const { t }: UseTranslationResponse<'spendingSummary', undefined> = useTranslation('spendingSummary');
    const locale: SupportedLocale = useLocale();
    const label: CategoryLabel = useCategoryLabel();
    const spent: string = formatCurrency(row.spentMinor, currency, locale);
    if (row.averageMinor === null) {
        return t('bars.trackLabel', { name: label(row), spent });
    }
    return t('bars.trackLabelAverage', { name: label(row), spent, average: formatCurrency(row.averageMinor, currency, locale) });
}

export function SpendingBarRow({ row, scale, month, currency, averageMonths }: SpendingBarRowProps): ReactElement {
    const locale: SupportedLocale = useLocale();
    const label: CategoryLabel = useCategoryLabel();
    const target: FlexibilityTarget = {
        id: row.categoryId,
        kind: CATEGORY_KIND.expense,
        flexibility: row.flexibility,
        systemKey: row.systemKey,
        name: row.name
    };
    return (
        <BarRowShell
            label={useTrackLabel(row, currency)}
            name={label(row)}
            chip={<DeltaChip row={row} />}
            amount={formatCurrency(row.spentMinor, currency, locale)}
            fillClass={BAR_FILL[row.flexibility === FLEXIBILITY.flexible ? FLEXIBILITY.flexible : FLEXIBILITY.fixed]}
            valuePercent={widthPercent(row.spentMinor, scale)}
            averagePercent={row.averageMinor === null ? null : widthPercent(row.averageMinor, scale)}
            tooltip={<BarTooltip row={row} month={month} currency={currency} averageMonths={averageMonths} />}
            aside={<FlexibilityToggle category={target} />}
        />
    );
}
