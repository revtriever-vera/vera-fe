import type { HoldingView, ValueSource } from '../types';

export type ValueSourceKey =
    | 'sources.brapi'
    | 'sources.finnhub'
    | 'sources.twelvedata'
    | 'sources.alphavantage'
    | 'sources.coingecko'
    | 'sources.mercadobitcoin'
    | 'sources.tesouro_direto'
    | 'sources.cvm'
    | 'sources.curve_cdi'
    | 'sources.curve_pre'
    | 'sources.curve_ipca'
    | 'sources.manual'
    | 'sources.unknown';

const SOURCE_KEYS: Readonly<Record<string, ValueSourceKey>> = {
    brapi: 'sources.brapi',
    finnhub: 'sources.finnhub',
    twelvedata: 'sources.twelvedata',
    alphavantage: 'sources.alphavantage',
    coingecko: 'sources.coingecko',
    mercadobitcoin: 'sources.mercadobitcoin',
    tesouro_direto: 'sources.tesouro_direto',
    cvm: 'sources.cvm',
    curve_cdi: 'sources.curve_cdi',
    curve_pre: 'sources.curve_pre',
    curve_ipca: 'sources.curve_ipca',
    manual: 'sources.manual'
};

const ESTIMATED_SOURCES: ReadonlySet<ValueSource> = new Set<ValueSource>(['curve_cdi', 'curve_pre', 'curve_ipca']);

export function valueSourceKey(source: string): ValueSourceKey {
    return SOURCE_KEYS[source] ?? 'sources.unknown';
}

export function isEstimatedSource(source: ValueSource): boolean {
    return ESTIMATED_SOURCES.has(source);
}

export function valuedSources(holdings: readonly HoldingView[]): ReadonlySet<string> {
    return new Set(
        holdings.filter((holding: HoldingView): boolean => !holding.missingQuote).map((holding: HoldingView): string => holding.valueSource)
    );
}
