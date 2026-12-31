import { createContext, type ComponentType, type Context } from 'react';
import { ComingSoonCard } from '../components/cards/coming-soon-card';
import type { EvolutionPreviewCard } from '../types';

export interface BankFixedIncomeProps {
    readonly disabled: boolean;
    readonly onSaved: (issuer: string) => void;
}

export interface BankConnectProps {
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
    readonly BankFixedIncome: ComponentType<BankFixedIncomeProps>;
    readonly BankConnect: ComponentType<BankConnectProps>;
    readonly EvolutionPreview: ComponentType<EvolutionPreviewProps>;
}

export const OnboardingSlotsContext: Context<OnboardingSlots> = createContext<OnboardingSlots>({
    BankFixedIncome: ComingSoonCard,
    BankConnect: ComingSoonCard,
    EvolutionPreview: ComingSoonCard
});
