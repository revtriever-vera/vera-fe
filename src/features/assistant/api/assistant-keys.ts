export const assistantKeys: {
    all: readonly ['assistant'];
    conversation: () => readonly ['assistant', 'conversation'];
    turn: (id: string) => readonly ['assistant', 'turn', string];
    sent: (id: string) => readonly ['assistant', 'turn', string, 'sent'];
    actions: () => readonly ['assistant', 'action'];
    action: (id: string) => readonly ['assistant', 'action', string];
} = {
    all: ['assistant'] as const,
    conversation: (): readonly ['assistant', 'conversation'] => [...assistantKeys.all, 'conversation'] as const,
    turn: (id: string): readonly ['assistant', 'turn', string] => [...assistantKeys.all, 'turn', id] as const,
    sent: (id: string): readonly ['assistant', 'turn', string, 'sent'] => [...assistantKeys.all, 'turn', id, 'sent'] as const,
    actions: (): readonly ['assistant', 'action'] => [...assistantKeys.all, 'action'] as const,
    action: (id: string): readonly ['assistant', 'action', string] => [...assistantKeys.actions(), id] as const
};

export const SPENDING_DATA_KEY: readonly ['spending'] = ['spending'] as const;
