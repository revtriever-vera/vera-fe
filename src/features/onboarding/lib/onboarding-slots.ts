import { createContext, type ComponentType, type Context } from 'react';
import { ComingSoonCard } from '../components/cards/coming-soon-card';

export interface BankFixedIncomeProps {
    readonly disabled: boolean;
    readonly onSaved: (issuer: string) => void;
}

export interface PluggyCredentialsProps {
    readonly disabled: boolean;
    readonly onSaved: () => void;
}

export interface PluggyConnectProps {
    readonly disabled: boolean;
    readonly onConnected: () => void;
}

export interface OnboardingSlots {
    readonly BankFixedIncome: ComponentType<BankFixedIncomeProps>;
    readonly PluggyCredentials: ComponentType<PluggyCredentialsProps>;
    readonly PluggyConnect: ComponentType<PluggyConnectProps>;
}

export const OnboardingSlotsContext: Context<OnboardingSlots> = createContext<OnboardingSlots>({
    BankFixedIncome: ComingSoonCard,
    PluggyCredentials: ComingSoonCard,
    PluggyConnect: ComingSoonCard
});
