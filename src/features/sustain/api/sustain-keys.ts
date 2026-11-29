export const sustainKeys: {
    all: readonly ['sustain'];
    detail: () => readonly ['sustain', 'detail'];
    simulation: (contributionMinor: number) => readonly ['sustain', 'simulation', number];
} = {
    all: ['sustain'] as const,
    detail: (): readonly ['sustain', 'detail'] => [...sustainKeys.all, 'detail'] as const,
    simulation: (contributionMinor: number): readonly ['sustain', 'simulation', number] =>
        [...sustainKeys.all, 'simulation', contributionMinor] as const
};
