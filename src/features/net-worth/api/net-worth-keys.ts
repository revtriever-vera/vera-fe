const ANY_HOLDER: string = 'any';

export const netWorthKeys: {
    all: readonly ['net-worth'];
    overview: (holder: string | undefined) => readonly ['net-worth', 'overview', string];
    history: () => readonly ['net-worth', 'history'];
} = {
    all: ['net-worth'] as const,
    overview: (holder: string | undefined): readonly ['net-worth', 'overview', string] =>
        [...netWorthKeys.all, 'overview', holder ?? ANY_HOLDER] as const,
    history: (): readonly ['net-worth', 'history'] => [...netWorthKeys.all, 'history'] as const
};
