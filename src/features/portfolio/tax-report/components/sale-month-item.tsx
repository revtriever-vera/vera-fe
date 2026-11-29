import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatCurrency } from '@/shared/lib/format/currency';
import { formatMonthName } from '@/shared/lib/format/date';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Money } from '@/shared/ui/money';
import { saleNotes } from '../lib/sale-months';
import { REPORT_CURRENCY, SALE_NOTES, type SaleMonth, type SaleNote } from '../types';
import { SectionHeading, type HeadingLevel } from './section-heading';

type Translate = UseTranslationResponse<'portfolioTaxReport', undefined>['t'];

export interface SaleMonthItemProps {
    readonly month: SaleMonth;
    readonly level: HeadingLevel;
}

function noteText(t: Translate, note: SaleNote, month: SaleMonth, locale: SupportedLocale): string {
    if (note === SALE_NOTES.stocks) {
        return t('sales.note.stocks', {
            amount: formatCurrency(month.stocksSoldMinor, REPORT_CURRENCY, locale),
            month: formatMonthName(month.month, locale)
        });
    }
    return t(`sales.note.${note}`);
}

function SoldAmount({ label, amountMinor }: { readonly label: string; readonly amountMinor: number }): ReactElement {
    return (
        <div className="flex min-w-0 flex-col gap-0.5">
            <dt className="text-xs text-content-muted">{label}</dt>
            <dd className="text-sm text-content">
                <Money amountMinor={amountMinor} currency={REPORT_CURRENCY} className="whitespace-nowrap" />
            </dd>
        </div>
    );
}

export function SaleMonthItem({ month, level }: SaleMonthItemProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioTaxReport', undefined> = useTranslation('portfolioTaxReport');
    const locale: SupportedLocale = useLocale();
    const notes: readonly SaleNote[] = saleNotes(month);
    return (
        <li className="flex flex-col gap-3 px-4 py-3">
            <SectionHeading level={level} className="text-sm font-semibold text-content first-letter:uppercase">
                {formatMonthName(month.month, locale)}
            </SectionHeading>
            <dl className="grid grid-cols-2 gap-x-4">
                <SoldAmount label={t('sales.stocks')} amountMinor={month.stocksSoldMinor} />
                <SoldAmount label={t('sales.others')} amountMinor={month.otherSoldMinor} />
            </dl>
            {notes.map((note: SaleNote): ReactElement => (
                <p key={note} className="border-l-2 border-caution pl-3 text-sm text-content">
                    {noteText(t, note, month, locale)}
                </p>
            ))}
        </li>
    );
}
