import type { SupportedLocale } from '@/shared/lib/locale';

const MAX_QUANTITY_DECIMALS: number = 8;

export function formatReviewQuantity(quantity: string, locale: SupportedLocale): string {
    const value: number = Number(quantity);
    if (!Number.isFinite(value)) {
        return quantity;
    }
    return new Intl.NumberFormat(locale, { maximumFractionDigits: MAX_QUANTITY_DECIMALS }).format(value);
}
