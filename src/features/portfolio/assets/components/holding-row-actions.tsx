import { Pencil, Tag, Trash2 } from 'lucide-react';
import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { Button } from '@/shared/ui/button';
import type { HoldingView } from '../../types';

export interface HoldingRowActionsProps {
    readonly holding: HoldingView;
    readonly onEdit: (holding: HoldingView) => void;
    readonly onRemove: (holding: HoldingView) => void;
    readonly onPrice?: (holding: HoldingView) => void;
    readonly priced?: boolean;
}

function PriceButton({
    holding,
    onPrice
}: {
    readonly holding: HoldingView;
    readonly onPrice: (holding: HoldingView) => void;
}): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    return (
        <Button
            variant="ghost"
            size="sm"
            aria-label={t('manualPrice.changeLabel', { symbol: holding.symbol })}
            onClick={(): void => {
                onPrice(holding);
            }}
        >
            <Tag className="size-4" aria-hidden="true" />
        </Button>
    );
}

export function HoldingRowActions({ holding, onEdit, onRemove, onPrice, priced = false }: HoldingRowActionsProps): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const { canEdit } = useRole();
    if (!canEdit) {
        return null;
    }
    return (
        <div className="flex items-center justify-end gap-1">
            {priced && onPrice !== undefined ? <PriceButton holding={holding} onPrice={onPrice} /> : null}
            {!holding.declared && holding.kind === 'fixed_income' ? (
                <Button
                    variant="ghost"
                    size="sm"
                    aria-label={t('actions.edit', { name: holding.symbol })}
                    onClick={(): void => {
                        onEdit(holding);
                    }}
                >
                    <Pencil className="size-4" aria-hidden="true" />
                </Button>
            ) : null}
            <Button
                variant="ghost"
                size="sm"
                aria-label={t('actions.remove', { name: holding.symbol })}
                onClick={(): void => {
                    onRemove(holding);
                }}
            >
                <Trash2 className="size-4" aria-hidden="true" />
            </Button>
        </div>
    );
}
