import type { AccountModules } from '@/app/providers/use-modules';
import type { Sustain, SustainState } from '../types';

export type SustainModule = keyof AccountModules;

const MISSING_MODULE: Readonly<Partial<Record<SustainState, SustainModule>>> = {
    needs_spending_module: 'spending',
    needs_portfolio_module: 'portfolio'
};

export function missingModuleOf(state: SustainState): SustainModule | null {
    return MISSING_MODULE[state] ?? null;
}

function hasBase(sustain: Sustain, module: SustainModule): boolean {
    if (module === 'spending') {
        return sustain.sustainable !== null;
    }
    return sustain.target !== null || (sustain.spending?.availableOn ?? null) !== null;
}

export function isModuleViewShown(sustain: Sustain): boolean {
    const module: SustainModule | null = missingModuleOf(sustain.state);
    return module === null || hasBase(sustain, module);
}
