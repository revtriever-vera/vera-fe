import { useState, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { useMediaQuery } from '@/shared/lib/use-media-query';
import type { AssetClassView, BaseCurrency, HoldingView } from '../../types';
import { EditFixedIncomeModal } from './edit-fixed-income-modal';
import { HoldingsCardList } from './holdings-card-list';
import type { HoldingsListProps } from './holdings-list.types';
import { HoldingsTable } from './holdings-table';
import { ManualPriceSlot } from './manual-price-slot';
import { usePriceEditor, type PriceEditor } from '../lib/use-price-editor';
import { RemoveHoldingDialog } from './remove-holding-dialog';

const NARROW_QUERY: string = '(max-width: 639px)';

interface EditTarget {
    readonly holding: HoldingView;
    readonly focusIssuer: boolean;
}

export interface HoldingsSectionProps {
    readonly holdings: readonly HoldingView[];
    readonly classes: readonly AssetClassView[];
    readonly baseCurrency: BaseCurrency;
}

interface EditSlotProps {
    readonly editing: EditTarget | null;
    readonly classes: readonly AssetClassView[];
    readonly onClose: () => void;
}

function EditSlot({ editing, classes, onClose }: EditSlotProps): ReactElement | null {
    return editing === null ? null : (
        <EditFixedIncomeModal
            titleId={editing.holding.id}
            name={editing.holding.symbol}
            focusIssuer={editing.focusIssuer}
            classes={classes}
            onClose={onClose}
        />
    );
}

function RemoveSlot({
    holding,
    onClose
}: {
    readonly holding: HoldingView | null;
    readonly onClose: (next: null) => void;
}): ReactElement | null {
    return holding === null ? null : (
        <RemoveHoldingDialog
            holding={holding}
            onClose={(): void => {
                onClose(null);
            }}
        />
    );
}

export function HoldingsSection({ holdings, classes, baseCurrency }: HoldingsSectionProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const narrow: boolean = useMediaQuery(NARROW_QUERY);
    const [editing, setEditing] = useState<EditTarget | null>(null);
    const [removing, setRemoving] = useState<HoldingView | null>(null);
    const { canEdit } = useRole();
    const prices: PriceEditor = usePriceEditor(canEdit);
    const List: (props: HoldingsListProps) => ReactElement = narrow ? HoldingsCardList : HoldingsTable;
    return (
        <div className="flex flex-col gap-3">
            <List
                holdings={holdings}
                classes={classes}
                baseCurrency={baseCurrency}
                onEdit={(holding: HoldingView): void => {
                    setEditing({ holding, focusIssuer: false });
                }}
                onCompleteIssuer={(holding: HoldingView): void => {
                    setEditing({ holding, focusIssuer: true });
                }}
                onRemove={setRemoving}
                onPrice={canEdit ? prices.open : undefined}
                pricedAssets={prices.pricedAssets}
            />
            <p className="text-xs text-content-muted">{t('page.reclassifyNote')}</p>
            <ManualPriceSlot editor={prices} />
            <EditSlot
                editing={editing}
                classes={classes}
                onClose={(): void => {
                    setEditing(null);
                }}
            />
            <RemoveSlot holding={removing} onClose={setRemoving} />
        </div>
    );
}
