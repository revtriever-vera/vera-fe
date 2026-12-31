import type { ReactElement } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useOnboardingState } from '@/features/onboarding/api/use-onboarding-state.query';
import { BANK_CONNECT_STEP, CONVERSATION_STATUS, type OnboardingState } from '@/features/onboarding/types';
import { BankReturnPage } from '@/features/spending/connections/pages/bank-return-page';
import { bankReturnSearchSchema, type BankReturnSearch } from '@/features/spending/connections/schemas/bank-return-search.schema';

function isOnboardingBankConnect(state: OnboardingState | undefined): boolean {
    return (
        state !== undefined &&
        state.status !== 'closed' &&
        state.script?.status === CONVERSATION_STATUS.active &&
        state.script.step === BANK_CONNECT_STEP
    );
}

function BankReturnRoute(): ReactElement {
    const search: BankReturnSearch = Route.useSearch();
    const onboarding: OnboardingState | undefined = useOnboardingState().data;
    return <BankReturnPage search={search} returnToOnboarding={isOnboardingBankConnect(onboarding)} />;
}

export const Route = createFileRoute('/_auth/_app/bank-return')({
    validateSearch: bankReturnSearchSchema,
    component: BankReturnRoute
});
