export const modulesKeys: {
    all: readonly ['modules'];
    update: () => readonly ['modules', 'update'];
} = {
    all: ['modules'] as const,
    update: (): readonly ['modules', 'update'] => [...modulesKeys.all, 'update'] as const
};
