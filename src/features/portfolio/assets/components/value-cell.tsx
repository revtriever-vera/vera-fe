import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatIsoDate, formatIsoDayMonth } from '@/shared/lib/format/date';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Badge } from '@/shared/ui/badge';
import { Money } from '@/shared/ui/money';
import type { BaseCurrency, HoldingView } from '../../types';
import { isCvmMarket } from '../lib/cnpj';
import { hasUnreliableValue, holdingFlags, type HoldingFlag } from '../lib/holding-flags';
import type { PriceAction } from '../lib/manual-price';
import { PriceActionButton, priceActionFor, type PriceHandler } from './price-action-button';

const FLAG_TONES: Readonly<Record<HoldingFlag, 'neutral' | 'caution'>> = {
    missing_quote: 'caution',
    stale: 'caution',
    estimated: 'neutral',
    matured: 'caution',
    missing_rate: 'caution',
    manual: 'neutral',
    manual_stale: 'caution'
};

function flagText(
    flag: HoldingFlag,
    holding: HoldingView,
    t: UseTranslationResponse<'portfolioAssets', undefined>['t'],
    locale: SupportedLocale
): string {
    if (flag === 'stale') {
        return holding.priceDate === null ? t('flags.staleUnknown') : t('flags.stale', { date: formatIsoDate(holding.priceDate, locale) });
    }
    if (flag === 'manual') {
        return holding.priceDate === null
            ? t('flags.manualUndated')
            : t('flags.manual', { date: formatIsoDayMonth(holding.priceDate, locale) });
    }
    return t(`flags.${flag}`);
}

function FlagChip({ flag, holding }: { readonly flag: HoldingFlag; readonly holding: HoldingView }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const locale: SupportedLocale = useLocale();
    return <Badge tone={FLAG_TONES[flag]}>{flagText(flag, holding, t, locale)}</Badge>;
}

function GrossQuoteChip({ holding }: { readonly holding: HoldingView }): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const locale: SupportedLocale = useLocale();
    if (!isCvmMarket(holding.market) || holding.priceDate === null || hasUnreliableValue(holding)) {
        return null;
    }
    return <Badge tone="neutral">{t('flags.grossQuote', { date: formatIsoDate(holding.priceDate, locale) })}</Badge>;
}

export interface FlagChipsProps {
    readonly holding: HoldingView;
    readonly hidden?: HoldingFlag | null;
}

export function FlagChips({ holding, hidden = null }: FlagChipsProps): ReactElement | null {
    const flags: readonly HoldingFlag[] = holdingFlags(holding).filter((flag: HoldingFlag): boolean => flag !== hidden);
    if (flags.length === 0) {
        return null;
    }
    return (
        <span className="flex flex-wrap gap-1">
            {flags.map((flag: HoldingFlag): ReactElement => (
                <FlagChip key={flag} flag={flag} holding={holding} />
            ))}
        </span>
    );
}

export interface ValueCellProps {
    readonly holding: HoldingView;
    readonly baseCurrency: BaseCurrency;
    readonly onPrice?: PriceHandler;
}

export function ValueCell({ holding, baseCurrency, onPrice }: ValueCellProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const action: PriceAction | null = priceActionFor(holding, onPrice);
    const unavailable: boolean = hasUnreliableValue(holding);
    const showNative: boolean = !unavailable && holding.nativeCurrency !== baseCurrency;
    return (
        <span className="flex flex-col gap-1">
            <span className="numeric font-semibold text-content">
                {unavailable ? t('valueUnavailable') : <Money amountMinor={holding.valueMinor} currency={baseCurrency} />}
            </span>
            {showNative ? (
                <span className="text-xs text-content-muted">
                    <Money amountMinor={holding.nativeValueMinor} currency={holding.nativeCurrency} />
                </span>
            ) : null}
            <GrossQuoteChip holding={holding} />
            <FlagChips holding={holding} hidden={action === 'enter' ? 'missing_quote' : null} />
            {action === null || onPrice === undefined ? null : (
                <PriceActionButton holding={holding} action={action} onPrice={onPrice} className="self-start" />
            )}
        </span>
    );
}
