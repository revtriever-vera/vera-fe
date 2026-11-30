import type { ReactElement } from 'react';
import { Link } from '@tanstack/react-router';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { BAR_FILL } from '../lib/bar-colors';
import { widthPercent } from '../lib/bar-scale';
import { BarRowShell } from './bar-row-shell';

export interface UncategorizedRowProps {
    readonly valueMinor: number;
    readonly count: number;
    readonly scale: number;
    readonly month: string;
    readonly currency: string;
}

function CategorizeLink({ month, className }: { readonly month: string; readonly className: string }): ReactElement {
    const { t }: UseTranslationResponse<'spendingSummary', undefined> = useTranslation('spendingSummary');
    return (
        <Link to="/spending/transactions" search={{ month, uncategorized: true }} className={className}>
            {t('bars.categorize')}
        </Link>
    );
}

function UncategorizedTooltip({ valueMinor, count, month, currency }: Omit<UncategorizedRowProps, 'scale'>): ReactElement {
    const { t }: UseTranslationResponse<'spendingSummary', undefined> = useTranslation('spendingSummary');
    const { t: tSpending }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const locale: SupportedLocale = useLocale();
    return (
        <div className="flex flex-col gap-0.5">
            <span className="font-semibold">{tSpending('categories.uncategorized')}</span>
            <span>{t('tooltip.spent', { value: formatCurrency(valueMinor, currency, locale) })}</span>
            <span>{t('tooltip.transactions', { count })}</span>
            <CategorizeLink month={month} className="mt-1 w-fit font-semibold underline underline-offset-2" />
        </div>
    );
}

export function UncategorizedRow(props: UncategorizedRowProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingSummary', undefined> = useTranslation('spendingSummary');
    const { t: tSpending }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const locale: SupportedLocale = useLocale();
    const spent: string = formatCurrency(props.valueMinor, props.currency, locale);
    return (
        <BarRowShell
            label={t('bars.uncategorizedTrackLabel', { spent })}
            name={tSpending('categories.uncategorized')}
            amount={spent}
            fillClass={BAR_FILL.uncategorized}
            valuePercent={widthPercent(props.valueMinor, props.scale)}
            averagePercent={null}
            tooltip={<UncategorizedTooltip {...props} />}
            aside={
                <CategorizeLink
                    month={props.month}
                    className="text-xs font-semibold text-accent-strong underline-offset-2 hover:underline"
                />
            }
        />
    );
}
