import { useState } from 'react';
import { FINANCING_OF, type NetWorthItem, type NetWorthKind } from '../types';

export type ItemAction = 'update' | 'edit' | 'end' | 'delete';

export type NetWorthDialog =
    { readonly type: 'add'; readonly kind: NetWorthKind | null } | { readonly type: ItemAction; readonly item: NetWorthItem };

export interface NetWorthDialogs {
    readonly dialog: NetWorthDialog | null;
    readonly followUp: NetWorthKind | null;
    readonly openAdd: (kind: NetWorthKind | null) => void;
    readonly openItem: (type: ItemAction, item: NetWorthItem) => void;
    readonly close: () => void;
    readonly created: (kind: NetWorthKind) => void;
    readonly dismissFollowUp: () => void;
}

export function useNetWorthDialogs(): NetWorthDialogs {
    const [dialog, setDialog] = useState<NetWorthDialog | null>(null);
    const [followUp, setFollowUp] = useState<NetWorthKind | null>(null);
    return {
        dialog,
        followUp,
        openAdd: (kind: NetWorthKind | null): void => {
            setFollowUp(null);
            setDialog({ type: 'add', kind });
        },
        openItem: (type: ItemAction, item: NetWorthItem): void => {
            setDialog({ type, item });
        },
        close: (): void => {
            setDialog(null);
        },
        created: (kind: NetWorthKind): void => {
            setDialog(null);
            setFollowUp(FINANCING_OF[kind] === undefined ? null : kind);
        },
        dismissFollowUp: (): void => {
            setFollowUp(null);
        }
    };
}
