import { LEARN_SEARCH_MAX, LEARN_SEARCH_MIN, type LearnQuickFilter } from '../types';

export function searchTerm(text: string): string | undefined {
    const term: string = text.trim();
    return term.length >= LEARN_SEARCH_MIN ? term.slice(0, LEARN_SEARCH_MAX) : undefined;
}

export function toggleFilter(current: LearnQuickFilter | undefined, filter: LearnQuickFilter): LearnQuickFilter | undefined {
    return current === filter ? undefined : filter;
}
