export const onboardingKeys: {
    all: readonly ['onboarding'];
    state: () => readonly ['onboarding', 'state'];
    conversation: () => readonly ['onboarding', 'conversation'];
} = {
    all: ['onboarding'] as const,
    state: (): readonly ['onboarding', 'state'] => [...onboardingKeys.all, 'state'] as const,
    conversation: (): readonly ['onboarding', 'conversation'] => [...onboardingKeys.all, 'conversation'] as const
};
