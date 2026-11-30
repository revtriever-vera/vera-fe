import type { SupportedLocale } from '@/shared/lib/locale';
import { previewValueMinor } from '../../assets/lib/preview-value';
import { minorToMajor } from './amount-minor';
import { floorToDecimals } from './decimal-text';

export interface PriceContext {
    readonly priceCurrency: string;
    readonly baseCurrency: string;
    readonly brlPerUsd: string | null;
}

export function needsRate(context: PriceContext): boolean {
    return context.priceCurrency !== context.baseCurrency;
}

function inPriceCurrency(amountMinor: number, context: PriceContext, locale: SupportedLocale): number | null {
    const major: number = minorToMajor(amountMinor, context.baseCurrency, locale);
    if (!needsRate(context)) {
        return major;
    }
    const rate: number = Number(context.brlPerUsd ?? '');
    if (!Number.isFinite(rate) || rate <= 0) {
        return null;
    }
    return context.baseCurrency === 'BRL' ? major / rate : major * rate;
}

export function quantityForAmount(
    amountMinor: number | null,
    price: string,
    decimals: number,
    context: PriceContext,
    locale: SupportedLocale
): string | null {
    const unit: number = Number(price);
    if (amountMinor === null || amountMinor <= 0 || !Number.isFinite(unit) || unit <= 0) {
        return null;
    }
    const available: number | null = inPriceCurrency(amountMinor, context, locale);
    return available === null ? null : floorToDecimals(available / unit, decimals);
}

export function costMinor(quantity: string, price: string, context: PriceContext): number | null {
    return previewValueMinor({
        quantity,
        price,
        priceCurrency: context.priceCurrency,
        baseCurrency: context.baseCurrency,
        brlPerUsd: context.brlPerUsd
    });
}

export function remainderMinor(totalMinor: number | null, usedMinor: number | null): number | null {
    if (totalMinor === null || usedMinor === null) {
        return null;
    }
    const left: number = totalMinor - usedMinor;
    return left > 0 ? left : null;
}
