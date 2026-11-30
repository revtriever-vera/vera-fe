import type { paths } from '@/shared/lib/api/schema';

export type ContributionSuggestion = paths['/portfolio/contributions/suggest']['post']['responses']['200']['content']['application/json'];
export type ContributionClass = ContributionSuggestion['classes'][number];
export type ContributionAsset = ContributionClass['assets'][number];
export type ContributionWarning = ContributionSuggestion['warnings'][number];
export type ContributionUnknownClass = ContributionSuggestion['unknownClasses'][number];
export type UnknownValueReason = ContributionUnknownClass['reasons'][number];

export const TARGETS_NOT_SET: string = 'contribution.targets_not_set';
export const VALUES_UNKNOWN: string = 'contribution.values_unknown';
export const TOO_MANY_REQUESTS: number = 429;

export type ContributionGoal = ContributionSuggestion['goals'][number];

export type BuyBody = paths['/positions/buys']['post']['requestBody']['content']['application/json'];
