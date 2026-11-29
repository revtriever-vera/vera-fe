export const inboxKeys: {
    all: readonly ['spending', 'inbox'];
    address: () => readonly ['spending', 'inbox', 'address'];
    settings: () => readonly ['spending', 'inbox', 'settings'];
    items: () => readonly ['spending', 'inbox', 'items'];
    pendingCount: () => readonly ['spending', 'inbox', 'pending-count'];
    senders: () => readonly ['spending', 'inbox', 'senders'];
} = {
    all: ['spending', 'inbox'] as const,
    address: (): readonly ['spending', 'inbox', 'address'] => [...inboxKeys.all, 'address'] as const,
    settings: (): readonly ['spending', 'inbox', 'settings'] => [...inboxKeys.all, 'settings'] as const,
    items: (): readonly ['spending', 'inbox', 'items'] => [...inboxKeys.all, 'items'] as const,
    pendingCount: (): readonly ['spending', 'inbox', 'pending-count'] => [...inboxKeys.all, 'pending-count'] as const,
    senders: (): readonly ['spending', 'inbox', 'senders'] => [...inboxKeys.all, 'senders'] as const
};
