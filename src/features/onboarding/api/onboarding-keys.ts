export const onboardingKeys: {
    all: readonly ['onboarding'];
    state: () => readonly ['onboarding', 'state'];
    conversation: () => readonly ['onboarding', 'conversation'];
} = {
    all: ['onboarding'] as const,
    state: (): readonly ['onboarding', 'state'] => [...onboardingKeys.all, 'state'] as const,
    conversation: (): readonly ['onboarding', 'conversation'] => [...onboardingKeys.all, 'conversation'] as const
};

export const SETTINGS_KEYS: {
    ai: readonly ['ai'];
    spending: readonly ['spending', 'settings'];
} = {
    ai: ['ai'] as const,
    spending: ['spending', 'settings'] as const
};
