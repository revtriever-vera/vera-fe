import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import type { HoldingView } from '../../types';
import { priceAction, type PriceAction } from '../lib/manual-price';

export type PriceHandler = (holding: HoldingView) => void;

export function priceActionFor(holding: HoldingView, onPrice: PriceHandler | undefined): PriceAction | null {
    return onPrice === undefined ? null : priceAction(holding);
}

export interface PriceActionButtonProps {
    readonly holding: HoldingView;
    readonly action: PriceAction;
    readonly onPrice: PriceHandler;
    readonly className?: string;
}

export function PriceActionButton({ holding, action, onPrice, className }: PriceActionButtonProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const enter: boolean = action === 'enter';
    return (
        <Button
            variant={enter ? 'secondary' : 'ghost'}
            size="sm"
            className={className}
            aria-label={
                enter ? t('manualPrice.enterLabel', { symbol: holding.symbol }) : t('manualPrice.refreshLabel', { symbol: holding.symbol })
            }
            onClick={(): void => {
                onPrice(holding);
            }}
        >
            {enter ? t('manualPrice.enter') : t('manualPrice.refresh')}
        </Button>
    );
}
