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
    portfolio: readonly ['portfolio'];
    netWorth: readonly ['net-worth'];
    ai: readonly ['ai'];
    spending: readonly ['spending', 'settings'];
} = {
    portfolio: ['portfolio'],
    netWorth: ['net-worth'],
    ai: ['ai'] as const,
    spending: ['spending', 'settings'] as const
};
