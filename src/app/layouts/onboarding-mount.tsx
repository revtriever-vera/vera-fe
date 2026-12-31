import type { ReactElement } from 'react';
import { PositionResult } from './position-result';
import { OnboardingSlotsContext, type OnboardingSlots } from '@/features/onboarding/lib/onboarding-slots';
import { OnboardingChatPage } from '@/features/onboarding/pages/onboarding-chat-page';
import { EvolutionPreview } from '@/features/portfolio/evolution/components/evolution-preview';
import { BankFixedIncomeForm } from '@/features/portfolio/assets/components/bank-fixed-income-form';
import { PluggyConnectButton } from '@/features/spending/connections/components/pluggy-connect-button';
import { PluggyCredentialsForm } from '@/features/spending/connections/components/pluggy-credentials-form';

export const ONBOARDING_SLOTS: OnboardingSlots = {
    PositionResult,
    BankFixedIncome: BankFixedIncomeForm,
    PluggyCredentials: PluggyCredentialsForm,
    PluggyConnect: PluggyConnectButton,
    EvolutionPreview
};

export function OnboardingMount(): ReactElement {
    return (
        <OnboardingSlotsContext value={ONBOARDING_SLOTS}>
            <OnboardingChatPage />
        </OnboardingSlotsContext>
    );
}
