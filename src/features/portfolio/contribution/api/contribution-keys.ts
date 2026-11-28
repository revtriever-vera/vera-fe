export const contributionKeys: {
    evolution: () => readonly ['portfolio', 'evolution', 'contribution'];
} = {
    evolution: (): readonly ['portfolio', 'evolution', 'contribution'] => ['portfolio', 'evolution', 'contribution'] as const
};
