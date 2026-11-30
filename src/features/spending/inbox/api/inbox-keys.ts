export const inboxKeys: {
    all: readonly ['spending', 'inbox'];
    address: () => readonly ['spending', 'inbox', 'address'];
    items: () => readonly ['spending', 'inbox', 'items'];
    pendingCount: () => readonly ['spending', 'inbox', 'pending-count'];
} = {
    all: ['spending', 'inbox'] as const,
    address: (): readonly ['spending', 'inbox', 'address'] => [...inboxKeys.all, 'address'] as const,
    items: (): readonly ['spending', 'inbox', 'items'] => [...inboxKeys.all, 'items'] as const,
    pendingCount: (): readonly ['spending', 'inbox', 'pending-count'] => [...inboxKeys.all, 'pending-count'] as const
};
