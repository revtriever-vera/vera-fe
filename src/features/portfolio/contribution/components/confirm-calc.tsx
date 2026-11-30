import type { ReactElement } from 'react';
import { useWatch, type Control } from 'react-hook-form';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { formatQuantity } from '../../assets/lib/format-quantity';
import { formatUnitPrice } from '../../assets/lib/format-unit-price';
import { isValidPrice, parsePriceInput } from '../../assets/lib/price-input';
import { isDecimalText, normalizeDecimalInput } from '../../assets/lib/quantity-decimals';
import { costMinor, type PriceContext } from '../lib/confirm-math';
import type { ContributionPick } from '../lib/use-contribution-flow';
import { useUnitWord, type UnitWord } from '../lib/use-unit-word';
import type { ConfirmContributionInput } from '../schemas/confirm-contribution.schema';

export interface ConfirmCalcProps {
    readonly control: Control<ConfirmContributionInput>;
    readonly pick: ContributionPick;
    readonly context: PriceContext;
}

interface CalcValues {
    readonly quantity: string;
    readonly unit: string;
    readonly price: string;
    readonly total: string;
}

function useCalcText({ control, pick, context }: ConfirmCalcProps): string {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const locale: SupportedLocale = useLocale();
    const unit: UnitWord = useUnitWord();
    const [amount, priceText, quantityText] = useWatch({ control, name: ['amount', 'price', 'quantity'] });
    const price: string = parsePriceInput(priceText);
    const quantity: string = normalizeDecimalInput(quantityText);
    const used: number | null =
        isValidPrice(price) && isDecimalText(quantity) && Number(quantity) > 0 ? costMinor(quantity, price, context) : null;
    if (used === null) {
        return t('confirm.calcMissing');
    }
    const values: CalcValues = {
        quantity: formatQuantity(quantity, pick.quantityDecimals, locale),
        unit: unit(pick.typeGroup, Number(quantity)),
        price: formatUnitPrice(price, context.priceCurrency, locale),
        total: formatCurrency(used, context.baseCurrency, locale)
    };
    const left: number = (amount ?? 0) - used;
    return left > 0
        ? t('confirm.calcLeft', { ...values, left: formatCurrency(left, context.baseCurrency, locale) })
        : t('confirm.calc', { ...values });
}

export function ConfirmCalc({ control, pick, context }: ConfirmCalcProps): ReactElement {
    const text: string = useCalcText({ control, pick, context });
    return (
        <p aria-live="polite" className="numeric rounded-control bg-surface-muted px-3 py-2 text-xs text-content-muted">
            {text}
        </p>
    );
}
