import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Badge } from '@/shared/ui/badge';
import { CLASS_TILE_TONES } from '../../components/class-tile';
import type { ClassColorKey } from '../../types';
import { formatQuantity } from '../../assets/lib/format-quantity';
import { isAddAssetType } from '../../assets/lib/asset-types';
import { formatUnitPrice } from '../../assets/lib/format-unit-price';
import type { AssetOption } from '../lib/asset-options';
import { useUnitWord, type UnitWord } from '../lib/use-unit-word';

export interface AssetOptionRowProps {
    readonly option: AssetOption;
    readonly colorKey: ClassColorKey;
    readonly currency: string;
    readonly tabIndex: number;
    readonly showHeldTag: boolean;
    readonly onPick: (option: AssetOption) => void;
    readonly onFocus: () => void;
}

const INITIALS_LENGTH: number = 3;

function initialsOf(symbol: string): string {
    const letters: string = symbol.replace(/[^\p{L}\p{N}]/gu, '').toUpperCase();
    return letters.slice(0, INITIALS_LENGTH) || symbol.slice(0, 2).toUpperCase();
}

function useOptionDetail(option: AssetOption, currency: string): string {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const { t: ta }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const locale: SupportedLocale = useLocale();
    const unit: UnitWord = useUnitWord();
    const { pick } = option;
    const typeName: string = isAddAssetType(pick.typeGroup) ? ta(`types.${pick.typeGroup}.name`) : pick.typeGroup;
    const parts: string[] = [option.kind === null ? typeName : ta(`kinds.${option.kind}`)];
    if (pick.unitPrice !== null && pick.priceCurrency !== null) {
        parts.push(formatUnitPrice(pick.unitPrice, pick.priceCurrency, locale));
    }
    if (pick.heldQuantity !== null) {
        const quantity: number = Number(pick.heldQuantity);
        parts.push(
            t('where.youHave', {
                quantity: formatQuantity(pick.heldQuantity, pick.quantityDecimals, locale),
                unit: unit(pick.typeGroup, quantity)
            })
        );
    }
    if (pick.heldQuantity === null && pick.heldValueMinor !== null) {
        parts.push(t('where.valueToday', { value: formatCurrency(pick.heldValueMinor, currency, locale) }));
    }
    return parts.join(' · ');
}

export function AssetOptionRow({ option, colorKey, currency, tabIndex, showHeldTag, onPick, onFocus }: AssetOptionRowProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const detail: string = useOptionDetail(option, currency);
    return (
        <button
            type="button"
            role="option"
            aria-selected={false}
            tabIndex={tabIndex}
            onFocus={onFocus}
            onClick={(): void => {
                onPick(option);
            }}
            className="flex w-full items-center gap-3 rounded-control border border-border bg-surface px-2.5 py-2 text-start transition-colors hover:border-accent hover:bg-accent-soft focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
        >
            <span
                aria-hidden="true"
                className={cn('grid size-9 shrink-0 place-items-center rounded-control text-2xs font-bold', CLASS_TILE_TONES[colorKey])}
            >
                {initialsOf(option.pick.symbol)}
            </span>
            <span className="flex min-w-0 flex-1 flex-col text-sm">
                <span className="truncate">
                    <b className="font-bold text-content">{option.pick.symbol}</b>{' '}
                    <span className="text-content-muted">{option.pick.name}</span>
                </span>
                <span className="numeric truncate text-xs text-content-muted">{detail}</span>
            </span>
            {showHeldTag && option.held ? <Badge tone="accent">{t('where.inPortfolio')}</Badge> : null}
        </button>
    );
}
