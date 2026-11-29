export const noticesKeys: {
    all: readonly ['notices'];
    preferences: () => readonly ['notices', 'preferences'];
    feed: () => readonly ['notices', 'feed'];
} = {
    all: ['notices'] as const,
    preferences: (): readonly ['notices', 'preferences'] => [...noticesKeys.all, 'preferences'] as const,
    feed: (): readonly ['notices', 'feed'] => [...noticesKeys.all, 'feed'] as const
};
