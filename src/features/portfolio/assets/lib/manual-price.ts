import { isoOf } from '@/shared/lib/calendar-grid';
import type { HoldingView, ManualPriceCurrency, ManualPriceView, ValueSource } from '../../types';

export type PriceAction = 'enter' | 'refresh';

export interface PriceDateRange {
    readonly min: string;
    readonly max: string;
}

const MANUAL_SOURCE: ValueSource = 'manual';
const PRICED_MARKETS: ReadonlySet<string> = new Set<string>(['B3', 'US', 'CRYPTO']);
const MAX_AGE_DAYS: number = 365;
const USD_CHOICES: readonly ManualPriceCurrency[] = ['USD', 'BRL'];
const BRL_CHOICES: readonly ManualPriceCurrency[] = ['BRL'];

export function canEnterPrice(holding: HoldingView): boolean {
    return (
        !holding.declared &&
        holding.kind === 'position' &&
        holding.assetId !== null &&
        holding.market !== null &&
        PRICED_MARKETS.has(holding.market)
    );
}

export function isManualPrice(holding: HoldingView): boolean {
    return !holding.declared && holding.valueSource === MANUAL_SOURCE && !holding.missingQuote;
}

export function priceAction(holding: HoldingView): PriceAction | null {
    if (!canEnterPrice(holding)) {
        return null;
    }
    if (holding.missingQuote) {
        return 'enter';
    }
    return isManualPrice(holding) && holding.stale ? 'refresh' : null;
}

export function priceCurrencies(holding: HoldingView): readonly ManualPriceCurrency[] {
    return holding.nativeCurrency === 'USD' ? USD_CHOICES : BRL_CHOICES;
}

export function manualTotalMinor(holdings: readonly HoldingView[]): number {
    return holdings.reduce(
        (sum: number, holding: HoldingView): number => sum + (isManualPrice(holding) && !holding.missingRate ? holding.valueMinor : 0),
        0
    );
}

export function hasManualPrice(holding: HoldingView, prices: ReadonlySet<string>): boolean {
    return !holding.declared && (isManualPrice(holding) || (holding.assetId !== null && prices.has(holding.assetId)));
}

export function manualPriceIndex(prices: readonly ManualPriceView[]): ReadonlyMap<string, ManualPriceView> {
    return new Map(prices.map((price: ManualPriceView): [string, ManualPriceView] => [price.assetId, price]));
}

export function priceDateRange(now: Date = new Date()): PriceDateRange {
    return {
        min: isoOf(now.getFullYear(), now.getMonth(), now.getDate() - MAX_AGE_DAYS),
        max: isoOf(now.getFullYear(), now.getMonth(), now.getDate())
    };
}
