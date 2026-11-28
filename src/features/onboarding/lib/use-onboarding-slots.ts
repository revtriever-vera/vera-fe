import { useContext } from 'react';
import { OnboardingSlotsContext, type OnboardingSlots } from './onboarding-slots';

export function useOnboardingSlots(): OnboardingSlots {
    return useContext(OnboardingSlotsContext);
}
