export const sustainKeys: {
    all: readonly ['sustain'];
    detail: () => readonly ['sustain', 'detail'];
} = {
    all: ['sustain'] as const,
    detail: (): readonly ['sustain', 'detail'] => [...sustainKeys.all, 'detail'] as const
};
