import type { ReactElement } from 'react';
import { Link } from '@tanstack/react-router';
import type { TFunction } from 'i18next';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { formatWholeMoney } from '../lib/sustain-view';
import type { SustainIncome } from '../types';

const LINK_CLASS: string = 'text-sm font-semibold text-accent-strong underline-offset-2 hover:underline';
const IMPORT_SEARCH: { readonly import: true } = { import: true };

export interface SustainIncomeLineProps {
    readonly income: SustainIncome | null;
    readonly currency: string;
}

function incomeSentence(t: TFunction<'sustain'>, income: SustainIncome, amount: string): string {
    if (income.state === 'short_history') {
        return t('income.short', { count: income.months, amount });
    }
    const groceries: number = income.groceriesMonths ?? 0;
    if (groceries > 0) {
        return t('income.groceries', { count: groceries, months: income.months, amount });
    }
    return t('income.total', { months: income.months, amount });
}

export function SustainIncomeLine({ income, currency }: SustainIncomeLineProps): ReactElement | null {
    const { t }: UseTranslationResponse<'sustain', undefined> = useTranslation('sustain');
    const locale: SupportedLocale = useLocale();
    const { canEdit } = useRole();
    if (income === null) {
        return null;
    }
    if (income.state === 'no_history') {
        return canEdit ? (
            <Link to="/portfolio/assets" search={IMPORT_SEARCH} className={LINK_CLASS}>
                {t('income.none')}
            </Link>
        ) : null;
    }
    const amount: string = formatWholeMoney(income.totalMinor ?? 0, currency, locale);
    return <p className="numeric text-sm text-content">{incomeSentence(t, income, amount)}</p>;
}
