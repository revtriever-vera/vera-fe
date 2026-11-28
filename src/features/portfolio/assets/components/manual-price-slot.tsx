import type { ReactElement } from 'react';
import type { PriceEditor } from '../lib/use-price-editor';
import { ManualPriceModal } from './manual-price-modal';

export function ManualPriceSlot({ editor }: { readonly editor: PriceEditor }): ReactElement | null {
    return editor.target === null ? null : <ManualPriceModal key={editor.target.assetId} target={editor.target} onClose={editor.close} />;
}
