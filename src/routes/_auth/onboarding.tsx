import { createFileRoute } from '@tanstack/react-router';
import { OnboardingMount } from '@/app/layouts/onboarding-mount';

export const Route = createFileRoute('/_auth/onboarding')({
    component: OnboardingMount
});
