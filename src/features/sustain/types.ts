import type { paths } from '@/shared/lib/api/schema';

export type Sustain = paths['/sustain']['get']['responses']['200']['content']['application/json'];
export type SustainState = Sustain['state'];
export type SustainPortfolio = NonNullable<Sustain['portfolio']>;
export type SustainSpending = NonNullable<Sustain['spending']>;
export type SustainCoverage = NonNullable<Sustain['coverage']>;
export type SustainIncome = NonNullable<Sustain['income']>;

export const SUSTAIN_SCREEN = {
    portfolio: 'portfolio',
    spending: 'spending'
} as const;

export type SustainScreen = (typeof SUSTAIN_SCREEN)[keyof typeof SUSTAIN_SCREEN];

export type SustainProjection = Sustain['projection'];
export type SustainProjectionState = SustainProjection['state'];
export type SustainContribution = NonNullable<SustainProjection['contribution']>;
export type SustainContributionSource = SustainContribution['source'];
export type SustainDetectedContribution = NonNullable<SustainProjection['detected']>;
export type SustainWithOptionalProjection = Omit<Sustain, 'projection'> & { readonly projection?: SustainProjection | null };
export type SustainSettings = paths['/sustain/settings']['patch']['responses']['200']['content']['application/json'];
