import { createFileRoute } from '@tanstack/react-router';
import { OnboardingChatPage } from '@/features/onboarding/pages/onboarding-chat-page';

export const Route = createFileRoute('/_auth/onboarding')({
    component: OnboardingChatPage
});
