import { useExchangeRate } from '../api/use-exchange-rate.query';
import { useQuotes, type QuoteBook } from '../api/use-quotes.query';
import { usePortfolioSettings } from '../../api/use-portfolio-settings.query';
import type { BaseCurrency, ManualPriceCurrency } from '../../types';
import type { CatalogAsset, ExchangeRateView, Quote } from '../types';
import { pricedByPerson } from './own-asset';
import { isValidPrice, parsePriceInput } from './price-input';
import { needsExchangeRate, previewValueMinor } from './preview-value';
import { normalizeDecimalInput } from './quantity-decimals';

export interface TypedPrice {
    readonly text: string;
    readonly currency: ManualPriceCurrency;
}

export interface PreviewValue {
    readonly quote: Quote | null;
    readonly asksPrice: boolean;
    readonly usesTypedPrice: boolean;
    readonly baseCurrency: BaseCurrency;
    readonly valueMinor: number | null;
    readonly exchangeMissing: boolean;
}

interface UnitPrice {
    readonly price: string;
    readonly currency: string;
}

function unitPriceOf(quote: Quote | null, typed: TypedPrice | null): UnitPrice | null {
    if (quote !== null) {
        return { price: quote.price, currency: quote.currency };
    }
    const price: string = typed === null ? '' : parsePriceInput(typed.text);
    return typed !== null && isValidPrice(price) ? { price, currency: typed.currency } : null;
}

interface ConvertedValue {
    readonly baseCurrency: BaseCurrency;
    readonly valueMinor: number | null;
    readonly exchangeMissing: boolean;
}

function useConvertedValue(unit: UnitPrice | null, quantityText: string): ConvertedValue {
    const baseCurrency: BaseCurrency = usePortfolioSettings().data?.baseCurrency ?? 'BRL';
    const needsRate: boolean = unit !== null && needsExchangeRate(unit.currency, baseCurrency);
    const rate: ExchangeRateView | undefined = useExchangeRate('USD', needsRate).data;
    const valueMinor: number | null =
        unit === null
            ? null
            : previewValueMinor({
                  quantity: normalizeDecimalInput(quantityText),
                  price: unit.price,
                  priceCurrency: unit.currency,
                  baseCurrency,
                  brlPerUsd: rate?.brlPerUnit ?? null
              });
    return { baseCurrency, valueMinor, exchangeMissing: needsRate && rate === undefined };
}

export function usePreviewValue(asset: CatalogAsset, quantityText: string, typed: TypedPrice | null = null): PreviewValue {
    const book: QuoteBook = useQuotes([asset.id]);
    const quote: Quote | null = book.quotes.get(asset.id) ?? null;
    const asksPrice: boolean = !book.isLoading && quote === null && pricedByPerson(asset);
    const unit: UnitPrice | null = unitPriceOf(quote, asksPrice ? typed : null);
    const converted: ConvertedValue = useConvertedValue(unit, quantityText);
    return { quote, asksPrice, usesTypedPrice: asksPrice && unit !== null, ...converted };
}
