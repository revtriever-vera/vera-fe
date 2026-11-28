import { X } from 'lucide-react';
import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Badge } from '@/shared/ui/badge';
import { Money } from '@/shared/ui/money';
import { ClassTile } from '../../components/class-tile';
import { toClassColorKey } from '../../lib/class-color';
import { useClassLabel, type ClassLabel } from '../../lib/use-class-label';
import type { AssetClassView, BaseCurrency, ClassColorKey, HoldingView } from '../../types';
import { formatQuantity } from '../lib/format-quantity';
import { unitLabelKey, type UnitLabelKey } from '../lib/unit-label';
import { hasValue } from '../lib/wallet-totals';
import { formatIsoDayMonth } from '@/shared/lib/format/date';
import { isManualPrice, type PriceAction } from '../lib/manual-price';
import { PriceActionButton, priceActionFor, type PriceHandler } from './price-action-button';

export interface WalletItemProps {
    readonly holding: HoldingView;
    readonly assetClass: AssetClassView | undefined;
    readonly baseCurrency: BaseCurrency;
    readonly onRemove: (holding: HoldingView) => void;
    readonly onPrice?: PriceHandler;
}

const FALLBACK_COLOR: ClassColorKey = 'c1';

function useDetail(holding: HoldingView, assetClass: AssetClassView | undefined): string {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const label: ClassLabel = useClassLabel();
    const locale: SupportedLocale = useLocale();
    const className: string =
        assetClass === undefined ? t(`types.${holding.typeGroup}.name`) : label(assetClass.systemKey, assetClass.name);
    if (holding.quantity === null) {
        return className;
    }
    const unit: UnitLabelKey | null = unitLabelKey(holding.typeGroup);
    const quantity: string = formatQuantity(holding.quantity, holding.quantityDecimals, locale);
    const unitName: string = unit === null ? '' : t(`wallet.units.${unit}`);
    const amount: string = unit === null ? quantity : `${quantity} ${unitName}`;
    return `${className} · ${amount}`;
}

function ManualBadge({ holding }: { readonly holding: HoldingView }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const locale: SupportedLocale = useLocale();
    if (holding.stale) {
        return <Badge tone="caution">{t('flags.manual_stale')}</Badge>;
    }
    const date: string | null = holding.priceDate === null ? null : formatIsoDayMonth(holding.priceDate, locale);
    return <Badge tone="neutral">{date === null ? t('flags.manualUndated') : t('flags.manual', { date })}</Badge>;
}

function QualityBadge({ holding, onPrice }: { readonly holding: HoldingView; readonly onPrice?: PriceHandler }): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const action: PriceAction | null = priceActionFor(holding, onPrice);
    const badge: ReactElement | null = isManualPrice(holding) ? <ManualBadge holding={holding} /> : null;
    if (action !== null && onPrice !== undefined) {
        return (
            <>
                {badge}
                <PriceActionButton holding={holding} action={action} onPrice={onPrice} />
            </>
        );
    }
    if (badge !== null) {
        return badge;
    }
    if (holding.missingQuote) {
        return <Badge tone="caution">{t('wallet.noQuote')}</Badge>;
    }
    return holding.missingRate ? <Badge tone="caution">{t('wallet.noRate')}</Badge> : null;
}

export function WalletItem({ holding, assetClass, baseCurrency, onRemove, onPrice }: WalletItemProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const detail: string = useDetail(holding, assetClass);
    return (
        <li className="flex items-center gap-2.5 rounded-control bg-surface p-2">
            <ClassTile
                systemKey={assetClass?.systemKey ?? null}
                colorKey={assetClass === undefined ? FALLBACK_COLOR : toClassColorKey(assetClass.colorKey)}
                size="sm"
            />
            <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-semibold text-content">{holding.symbol}</span>
                <span className="text-xs text-content-muted">{detail}</span>
            </span>
            <span className="flex shrink-0 flex-col items-end gap-0.5 text-sm font-semibold text-content">
                {hasValue(holding) ? (
                    <Money amountMinor={holding.valueMinor} currency={baseCurrency} />
                ) : (
                    <span>{t('position.valueEmpty')}</span>
                )}
                <QualityBadge holding={holding} onPrice={onPrice} />
            </span>
            <button
                type="button"
                aria-label={t('wallet.remove', { symbol: holding.symbol })}
                onClick={(): void => {
                    onRemove(holding);
                }}
                className="grid size-8 shrink-0 place-items-center rounded-control text-content-muted transition-colors hover:bg-critical/10 hover:text-critical focus-visible:ring-2 focus-visible:ring-accent/30 focus-visible:outline-none"
            >
                <X className="size-4" aria-hidden="true" />
            </button>
        </li>
    );
}
