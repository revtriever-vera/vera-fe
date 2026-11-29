import type { SustainContributionSource, SustainProjection, SustainWithOptionalProjection } from '../types';

export const MAX_CONTRIBUTION_MINOR: number = 100_000_000;

export type ProjectionHeadlineKey =
    'projection.ready' | 'projection.noContribution' | 'projection.already' | 'projection.beyond' | 'projection.beyondNoContribution';

export function readProjection(sustain: SustainWithOptionalProjection | undefined): SustainProjection | null {
    const projection: SustainProjection | null = sustain?.projection ?? null;
    if (projection === null || projection.state === 'unavailable') {
        return null;
    }
    return projection;
}

export function contributionSource(projection: SustainProjection): SustainContributionSource {
    return projection.contribution?.source ?? 'none';
}

export function contributionMinor(projection: SustainProjection): number {
    return projection.contribution?.monthlyMinor ?? 0;
}

export function isContributionInRange(minor: number): boolean {
    return minor >= 0 && minor <= MAX_CONTRIBUTION_MINOR;
}

export function headlineKey(projection: SustainProjection): ProjectionHeadlineKey {
    const none: boolean = contributionMinor(projection) === 0;
    if (projection.state === 'already') {
        return 'projection.already';
    }
    if (projection.state === 'beyond_horizon') {
        return none ? 'projection.beyondNoContribution' : 'projection.beyond';
    }
    return none ? 'projection.noContribution' : 'projection.ready';
}

export function asksForContribution(projection: SustainProjection): boolean {
    return projection.state === 'beyond_horizon' || contributionMinor(projection) === 0;
}
