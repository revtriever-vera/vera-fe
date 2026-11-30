import { useState } from 'react';

export type ContributionStep = 1 | 2 | 3;

export type TitleTab = 'bank' | 'treasury';

export interface ContributionPick {
    readonly assetId: string;
    readonly symbol: string;
    readonly name: string;
    readonly typeGroup: string;
    readonly quantityDecimals: number;
    readonly assetCurrency: string;
    readonly positionId: string | null;
    readonly heldQuantity: string | null;
    readonly heldValueMinor: number | null;
    readonly unitPrice: string | null;
    readonly priceCurrency: string | null;
}

interface FlowState {
    readonly step: ContributionStep;
    readonly draftMinor: number | null;
    readonly classId: string | null;
    readonly pick: ContributionPick | null;
    readonly query: string;
    readonly titleTab: TitleTab;
    readonly touched: boolean;
    readonly discarding: boolean;
}

export interface ContributionFlow extends FlowState {
    readonly setDraft: (minor: number | null) => void;
    readonly chooseClass: (classId: string) => void;
    readonly choosePick: (pick: ContributionPick) => void;
    readonly setQuery: (query: string) => void;
    readonly setTitleTab: (tab: TitleTab) => void;
    readonly back: () => void;
    readonly touch: () => void;
    readonly askClose: () => boolean;
    readonly keepEditing: () => void;
}

function initialState(amountMinor: number | null): FlowState {
    return { step: 1, draftMinor: amountMinor, classId: null, pick: null, query: '', titleTab: 'bank', touched: false, discarding: false };
}

function chosen(current: FlowState, classId: string): FlowState {
    const same: boolean = current.classId === classId;
    return {
        ...current,
        step: 2,
        classId,
        query: same ? current.query : '',
        titleTab: same ? current.titleTab : 'bank',
        discarding: false
    };
}

function previous(current: FlowState): FlowState {
    return { ...current, step: current.step === 3 ? 2 : 1, discarding: false };
}

export function useContributionFlow(amountMinor: number | null): ContributionFlow {
    const [state, setState] = useState<FlowState>((): FlowState => initialState(amountMinor));
    const update = (change: (current: FlowState) => FlowState): void => {
        setState(change);
    };
    return {
        ...state,
        setDraft: (minor: number | null): void => {
            update((current: FlowState): FlowState => ({ ...current, draftMinor: minor }));
        },
        chooseClass: (classId: string): void => {
            update((current: FlowState): FlowState => chosen(current, classId));
        },
        choosePick: (pick: ContributionPick): void => {
            update((current: FlowState): FlowState => ({ ...current, step: 3, pick, discarding: false }));
        },
        setQuery: (query: string): void => {
            update((current: FlowState): FlowState => ({ ...current, query }));
        },
        setTitleTab: (titleTab: TitleTab): void => {
            update((current: FlowState): FlowState => ({ ...current, titleTab }));
        },
        back: (): void => {
            update(previous);
        },
        touch: (): void => {
            update((current: FlowState): FlowState => (current.touched ? current : { ...current, touched: true }));
        },
        askClose: (): boolean => {
            const asks: boolean = state.touched && state.step >= 2 && !state.discarding;
            update((current: FlowState): FlowState => ({ ...current, discarding: asks }));
            return !asks;
        },
        keepEditing: (): void => {
            update((current: FlowState): FlowState => ({ ...current, discarding: false }));
        }
    };
}
