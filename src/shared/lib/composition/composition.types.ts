import type { ReactNode } from 'react';

export interface CompositionSlice {
    readonly key: string;
    readonly label: string;
    readonly valueMinor: number;
    readonly colorToken: string;
    readonly details?: ReactNode;
}

export interface CompositionGroup {
    readonly key: string;
    readonly label: string;
    readonly details?: ReactNode;
    readonly slices: readonly CompositionSlice[];
}

export interface InvestmentsComposition {
    readonly loading: boolean;
    readonly currency: string | null;
    readonly group: CompositionGroup | null;
    readonly footer: ReactNode;
    readonly emptyState: ReactNode;
}
