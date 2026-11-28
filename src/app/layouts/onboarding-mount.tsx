import type { ReactElement } from 'react';
import { OnboardingSlotsContext, type OnboardingSlots } from '@/features/onboarding/lib/onboarding-slots';
import { OnboardingChatPage } from '@/features/onboarding/pages/onboarding-chat-page';
import { BankFixedIncomeForm } from '@/features/portfolio/assets/components/bank-fixed-income-form';

export const ONBOARDING_SLOTS: OnboardingSlots = {
    BankFixedIncome: BankFixedIncomeForm
};

export function OnboardingMount(): ReactElement {
    return (
        <OnboardingSlotsContext value={ONBOARDING_SLOTS}>
            <OnboardingChatPage />
        </OnboardingSlotsContext>
    );
}
