import { ApiError } from '@/shared/lib/api/api-error';
import type { BillingPlan } from './billing-types';

export const CAP_REACHED_TYPE: string = 'usage.cap_reached';

export interface CapReached {
    readonly plan: BillingPlan | null;
    readonly resetsAt: string | null;
}

function planOf(value: unknown): BillingPlan | null {
    return value === 'free' || value === 'premium' ? value : null;
}

export function capReachedOf(error: Error | null): CapReached | null {
    if (!(error instanceof ApiError) || error.problem.type !== CAP_REACHED_TYPE) {
        return null;
    }
    const resetsAt: unknown = error.problem.meta?.['resetsAt'];
    return { plan: planOf(error.problem.meta?.['plan']), resetsAt: typeof resetsAt === 'string' ? resetsAt : null };
}

export function isFreeCapReached(error: Error | null): boolean {
    return capReachedOf(error)?.plan === 'free';
}
