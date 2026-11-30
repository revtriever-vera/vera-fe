import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';

export type QuoteLineKey =
    | 'dataSources.b3'
    | 'dataSources.us'
    | 'dataSources.crypto'
    | 'dataSources.mercadobitcoin'
    | 'dataSources.treasury'
    | 'dataSources.manual';

interface QuoteLine {
    readonly key: QuoteLineKey;
    readonly sources: readonly string[];
}

const COINGECKO_URL: string = 'https://www.coingecko.com/';

const QUOTE_LINES: readonly QuoteLine[] = [
    { key: 'dataSources.b3', sources: ['brapi'] },
    { key: 'dataSources.us', sources: ['finnhub', 'twelvedata', 'alphavantage'] },
    { key: 'dataSources.crypto', sources: ['coingecko'] },
    { key: 'dataSources.mercadobitcoin', sources: ['mercadobitcoin'] },
    { key: 'dataSources.treasury', sources: ['tesouro_direto'] },
    { key: 'dataSources.manual', sources: ['manual'] }
];

export type FixedSourceKey = 'dataSources.exchange' | 'dataSources.series' | 'dataSources.estimate';

export const FIXED_SOURCE_KEYS: readonly FixedSourceKey[] = ['dataSources.exchange', 'dataSources.series', 'dataSources.estimate'];

export const COINGECKO_SOURCE: string = 'coingecko';

export function quoteLineKeys(sources: ReadonlySet<string>): readonly QuoteLineKey[] {
    return QUOTE_LINES.filter((line: QuoteLine): boolean => line.sources.some((source: string): boolean => sources.has(source))).map(
        (line: QuoteLine): QuoteLineKey => line.key
    );
}

export function CoinGeckoAttribution({ className }: { readonly className?: string }): ReactElement {
    const { t }: UseTranslationResponse<'portfolio', undefined> = useTranslation('portfolio');
    return (
        <a
            href={COINGECKO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={cn('font-semibold text-accent-strong underline', className)}
        >
            {t('dataSources.coingeckoLink')}
        </a>
    );
}
