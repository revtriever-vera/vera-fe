import type { ReactElement } from 'react';
import { OnboardingSlotsContext, type OnboardingSlots } from '@/features/onboarding/lib/onboarding-slots';
import { OnboardingChatPage } from '@/features/onboarding/pages/onboarding-chat-page';
import { EvolutionPreview } from '@/features/portfolio/evolution/components/evolution-preview';
import { BankFixedIncomeForm } from '@/features/portfolio/assets/components/bank-fixed-income-form';
import { OnboardingBankConnect } from '@/features/spending/connections/components/onboarding-bank-connect';

export const ONBOARDING_SLOTS: OnboardingSlots = {
    BankFixedIncome: BankFixedIncomeForm,
    BankConnect: OnboardingBankConnect,
    EvolutionPreview
};

export function OnboardingMount(): ReactElement {
    return (
        <OnboardingSlotsContext value={ONBOARDING_SLOTS}>
            <OnboardingChatPage />
        </OnboardingSlotsContext>
    );
}
