import type { ReactElement } from 'react';
import { Info } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';

export interface DataSourcesNoteProps {
    readonly sources: ReadonlySet<string>;
    readonly className?: string;
}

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

function CoinGeckoLine(): ReactElement {
    const { t }: UseTranslationResponse<'portfolio', undefined> = useTranslation('portfolio');
    return (
        <li>
            {t('dataSources.crypto')}{' '}
            <a href={COINGECKO_URL} target="_blank" rel="noopener noreferrer" className="font-semibold text-accent-strong underline">
                {t('dataSources.coingeckoLink')}
            </a>
        </li>
    );
}

export function DataSourcesNote({ sources, className }: DataSourcesNoteProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolio', undefined> = useTranslation('portfolio');
    const lines: readonly QuoteLine[] = QUOTE_LINES.filter((line: QuoteLine): boolean =>
        line.sources.some((source: string): boolean => sources.has(source))
    );
    return (
        <aside aria-labelledby="portfolio-data-sources" className={cn('flex gap-2 text-xs text-content-muted', className)}>
            <Info aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <div className="flex flex-col gap-1">
                <h2 id="portfolio-data-sources" className="font-semibold text-content">
                    {t('dataSources.title')}
                </h2>
                <ul className="flex flex-col gap-0.5">
                    {lines.map((line: QuoteLine): ReactElement =>
                        line.key === 'dataSources.crypto' ? <CoinGeckoLine key={line.key} /> : <li key={line.key}>{t(line.key)}</li>
                    )}
                    <li>{t('dataSources.exchange')}</li>
                    <li>{t('dataSources.series')}</li>
                    <li>{t('dataSources.estimate')}</li>
                </ul>
            </div>
        </aside>
    );
}
