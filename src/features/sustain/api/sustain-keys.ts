import type { AccountModules } from '@/app/providers/use-modules';

export const sustainKeys: {
    all: readonly ['sustain'];
    detail: (modules: AccountModules) => readonly ['sustain', 'detail', boolean, boolean];
} = {
    all: ['sustain'] as const,
    detail: (modules: AccountModules): readonly ['sustain', 'detail', boolean, boolean] =>
        [...sustainKeys.all, 'detail', modules.portfolio, modules.spending] as const
};
