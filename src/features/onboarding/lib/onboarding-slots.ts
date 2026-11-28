import { createContext, type ComponentType, type Context } from 'react';
import { ComingSoonCard } from '../components/cards/coming-soon-card';

export interface BankFixedIncomeProps {
    readonly disabled: boolean;
    readonly onSaved: (issuer: string) => void;
}

export interface OnboardingSlots {
    readonly BankFixedIncome: ComponentType<BankFixedIncomeProps>;
}

export const OnboardingSlotsContext: Context<OnboardingSlots> = createContext<OnboardingSlots>({
    BankFixedIncome: ComingSoonCard
});
