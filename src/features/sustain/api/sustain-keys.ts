import type { AccountModules } from '@/app/providers/use-modules';

export const sustainKeys: {
    all: readonly ['sustain'];
    detail: (modules: AccountModules) => readonly ['sustain', 'detail', boolean, boolean];
    simulation: (modules: AccountModules, contributionMinor: number) => readonly ['sustain', 'simulation', boolean, boolean, number];
} = {
    all: ['sustain'] as const,
    detail: (modules: AccountModules): readonly ['sustain', 'detail', boolean, boolean] =>
        [...sustainKeys.all, 'detail', modules.portfolio, modules.spending] as const,
    simulation: (modules: AccountModules, contributionMinor: number): readonly ['sustain', 'simulation', boolean, boolean, number] =>
        [...sustainKeys.all, 'simulation', modules.portfolio, modules.spending, contributionMinor] as const
};
