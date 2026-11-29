import type { ApiPaths } from '@/shared/lib/api/api-paths';

export type Evolution = ApiPaths['/portfolio/evolution']['get']['responses']['200']['content']['application/json'];
export type EvolutionStatus = Evolution['status'];
export type EvolutionClass = Evolution['classes'][number];
export type EvolutionPoint = Evolution['points'][number];
export type EvolutionPeriod = NonNullable<Evolution['period']>;
export type EvolutionRankingRow = Evolution['ranking'][number];
export type ClassValue = EvolutionPoint['byClass'][number];
export type ClassContribution = EvolutionPoint['contributionByClass'][number];

export const EVOLUTION_STATUS = {
    ready: 'ready',
    building: 'building',
    empty: 'empty'
} as const satisfies Record<string, EvolutionStatus>;

export const POINT_KIND = {
    month: 'month',
    today: 'today'
} as const satisfies Record<string, EvolutionPoint['kind']>;

export const EVOLUTION_RANGES = ['6m', '1y', '3y', 'all'] as const;

export type EvolutionRange = (typeof EVOLUTION_RANGES)[number];

export const DEFAULT_RANGE: EvolutionRange = 'all';

export const AREA_MODES = ['value', 'share'] as const;

export type AreaMode = (typeof AREA_MODES)[number];

export const PREVIEW_STATE = {
    loading: 'loading',
    building: 'building',
    line: 'line',
    none: 'none'
} as const;
