import { createContext, type ComponentType, type Context } from 'react';
import { ComingSoonCard } from '../components/cards/coming-soon-card';
import type { EvolutionPreviewCard } from '../types';

export interface BankFixedIncomeProps {
    readonly disabled: boolean;
    readonly onSaved: (issuer: string) => void;
}

export interface PluggyCredentialsProps {
    readonly onStart?: () => void;
    readonly disabled: boolean;
    readonly onSaved: () => void;
}

export interface PluggyConnectProps {
    readonly disabled: boolean;
    readonly onConnected: () => void;
}

export interface EvolutionPreviewProps {
    readonly firstMonth: string;
    readonly operationCount: number;
    readonly contributionMinor: number;
    readonly currency: string;
    readonly status: EvolutionPreviewCard['status'];
}

export interface OnboardingSlots {
    readonly PositionResult: ComponentType;
    readonly BankFixedIncome: ComponentType<BankFixedIncomeProps>;
    readonly PluggyCredentials: ComponentType<PluggyCredentialsProps>;
    readonly PluggyConnect: ComponentType<PluggyConnectProps>;
    readonly EvolutionPreview: ComponentType<EvolutionPreviewProps>;
}

export const OnboardingSlotsContext: Context<OnboardingSlots> = createContext<OnboardingSlots>({
    PositionResult: ComingSoonCard,
    BankFixedIncome: ComingSoonCard,
    PluggyCredentials: ComingSoonCard,
    PluggyConnect: ComingSoonCard,
    EvolutionPreview: ComingSoonCard
});
