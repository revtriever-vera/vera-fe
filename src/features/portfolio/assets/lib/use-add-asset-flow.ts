import { useState } from 'react';
import type { CatalogAsset } from '../types';
import type { AddAssetType } from './asset-types';
import type { RegisterDraft } from './own-asset';

interface FlowState {
    readonly type: AddAssetType | null;
    readonly lastType: AddAssetType | null;
    readonly query: string;
    readonly picked: CatalogAsset | null;
    readonly existingPositionId: string | null;
    readonly registering: RegisterDraft | null;
    readonly focusQuantity: boolean;
}

export interface AddAssetFlow extends FlowState {
    readonly selectType: (type: AddAssetType) => void;
    readonly goBack: () => void;
    readonly setQuery: (query: string) => void;
    readonly pick: (asset: CatalogAsset, heldPositionId: string | null, focusQuantity?: boolean) => void;
    readonly editExisting: (positionId: string) => void;
    readonly startRegister: (draft: RegisterDraft) => void;
}

function initialState(initialType: AddAssetType | undefined, lastType: AddAssetType | null = null): FlowState {
    return {
        type: initialType ?? null,
        lastType,
        query: '',
        picked: null,
        existingPositionId: null,
        registering: null,
        focusQuantity: false
    };
}

export function useAddAssetFlow(initialType?: AddAssetType): AddAssetFlow {
    const [state, setState] = useState<FlowState>(initialState(initialType));
    return {
        ...state,
        selectType: (type: AddAssetType): void => {
            setState(initialState(type));
        },
        goBack: (): void => {
            setState((current: FlowState): FlowState => initialState(undefined, current.type));
        },
        setQuery: (query: string): void => {
            setState((current: FlowState): FlowState => ({ ...current, query, registering: null }));
        },
        pick: (asset: CatalogAsset, heldPositionId: string | null, focusQuantity: boolean = false): void => {
            setState((current: FlowState): FlowState => ({
                ...current,
                picked: asset,
                existingPositionId: heldPositionId,
                registering: null,
                focusQuantity
            }));
        },
        editExisting: (positionId: string): void => {
            setState((current: FlowState): FlowState => ({ ...current, existingPositionId: positionId }));
        },
        startRegister: (draft: RegisterDraft): void => {
            setState((current: FlowState): FlowState => ({ ...current, picked: null, existingPositionId: null, registering: draft }));
        }
    };
}
