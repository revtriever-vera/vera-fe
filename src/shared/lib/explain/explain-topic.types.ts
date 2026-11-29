import type { paths } from '@/shared/lib/api/schema';

type StudyMaterialItem = paths['/study/materials']['get']['responses']['200']['content']['application/json']['items'][number];

export type StudyTrigger = StudyMaterialItem['triggers'][number];
export type StudyClassKey = StudyMaterialItem['classKeys'][number];

export const EXPLAIN_POINTS = {
    fgcAlert: 'fgc_alert',
    maturityAlert: 'maturity_alert',
    largestDeviation: 'largest_deviation',
    issuerConcentration: 'issuer_concentration',
    classPage: 'class_page',
    spendingAboveAverage: 'spending_above_average',
    cutsStatus: 'cuts_status',
    goalBehind: 'goal_behind'
} as const;

export type ExplainPoint = (typeof EXPLAIN_POINTS)[keyof typeof EXPLAIN_POINTS];

export type ExplainTone = 'neutral' | 'caution' | 'accent';

export interface ExplainTopic {
    readonly trigger: StudyTrigger | null;
    readonly classKey: StudyClassKey | null;
}

export interface ExplainProps {
    readonly topic: ExplainTopic;
    readonly point: ExplainPoint;
    readonly tone?: ExplainTone;
}
