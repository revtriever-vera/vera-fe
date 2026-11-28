import type { ReactElement } from 'react';
import { Check, Minus, type LucideIcon } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Card } from '@/shared/ui/card';
import { AI_LIMIT_CENTS, type MeteredPlan } from '../lib/plan-limits';
import type { BillingMe } from '../types';

interface CompareRow {
    readonly key: 'wallet' | 'spending' | 'cuts' | 'export' | 'assistant' | 'summaries' | 'calendar' | 'whatsapp';
    readonly free: boolean;
}

const ROWS: readonly CompareRow[] = [
    { key: 'wallet', free: true },
    { key: 'spending', free: true },
    { key: 'cuts', free: true },
    { key: 'export', free: true },
    { key: 'assistant', free: true },
    { key: 'summaries', free: true },
    { key: 'calendar', free: true },
    { key: 'whatsapp', free: false }
];

const CELL: string = 'py-2 text-center';
const AMOUNT_CELL: string = 'py-2 text-center whitespace-nowrap tabular-nums';

function Mark({ included }: { readonly included: boolean }): ReactElement {
    const { t }: UseTranslationResponse<'billing', undefined> = useTranslation('billing');
    const Icon: LucideIcon = included ? Check : Minus;
    return (
        <span className={included ? 'text-positive' : 'text-content-subtle'}>
            <Icon className="mx-auto size-4" aria-hidden="true" />
            <span className="sr-only">{t(included ? 'planTab.compare.included' : 'planTab.compare.notIncluded')}</span>
        </span>
    );
}

function RowLabel({ children }: { readonly children: string }): ReactElement {
    return (
        <th scope="row" className="py-2 pr-3 text-left font-normal text-content">
            {children}
        </th>
    );
}

function CompareLine({ row }: { readonly row: CompareRow }): ReactElement {
    const { t }: UseTranslationResponse<'billing', undefined> = useTranslation('billing');
    return (
        <tr className="border-b border-border last:border-0">
            <RowLabel>{t(`planTab.compare.rows.${row.key}`)}</RowLabel>
            <td className={CELL}>
                <Mark included={row.free} />
            </td>
            <td className={CELL}>
                <Mark included />
            </td>
        </tr>
    );
}

function AiLimitLine({ currency }: { readonly currency: string }): ReactElement {
    const { t }: UseTranslationResponse<'billing', undefined> = useTranslation('billing');
    const locale: SupportedLocale = useLocale();
    const amount = (plan: MeteredPlan): string =>
        t('planTab.compare.perMonth', { amount: formatCurrency(AI_LIMIT_CENTS[plan], currency, locale) });
    return (
        <tr className="border-b border-border last:border-0">
            <RowLabel>{t('planTab.compare.rows.aiLimit')}</RowLabel>
            <td className={AMOUNT_CELL}>{amount('free')}</td>
            <td className={AMOUNT_CELL}>{amount('premium')}</td>
        </tr>
    );
}

function CompareHead(): ReactElement {
    const { t }: UseTranslationResponse<'billing', undefined> = useTranslation('billing');
    return (
        <thead>
            <tr className="border-b border-border text-left text-xs text-content-subtle">
                <th scope="col" className="py-2 pr-3 font-medium">
                    {t('planTab.compare.feature')}
                </th>
                <th scope="col" className="w-24 py-2 text-center font-medium">
                    {t('planTab.cards.freeLabel')}
                </th>
                <th scope="col" className="w-24 py-2 text-center font-medium">
                    {t('planTab.cards.premiumLabel')}
                </th>
            </tr>
        </thead>
    );
}

export interface PlanCompareTableProps {
    readonly me: BillingMe;
}

export function PlanCompareTable({ me }: PlanCompareTableProps): ReactElement {
    const { t }: UseTranslationResponse<'billing', undefined> = useTranslation('billing');
    return (
        <Card className="flex flex-col gap-3">
            <h2 className="m-0 text-base font-semibold text-content">{t('planTab.compare.title')}</h2>
            <div className="overflow-x-auto">
                <table aria-label={t('planTab.compare.label')} className="w-full text-sm">
                    <CompareHead />
                    <tbody>
                        {ROWS.map((row: CompareRow): ReactElement => (
                            <CompareLine key={row.key} row={row} />
                        ))}
                        <AiLimitLine currency={me.currency} />
                    </tbody>
                </table>
            </div>
            <p className="m-0 text-xs text-content-muted">{t('planTab.compare.note')}</p>
        </Card>
    );
}
