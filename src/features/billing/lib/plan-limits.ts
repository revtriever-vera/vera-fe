import type { BillingPlan } from '@/shared/lib/billing/billing-types';
import type { BillingUsage } from '../types';

export type MeteredPlan = Extract<BillingPlan, 'free' | 'premium'>;

export const AI_LIMIT_CENTS: Readonly<Record<MeteredPlan, number>> = { free: 500, premium: 1000 };

const MICROS_PER_CENT: number = 10_000;

function isMetered(plan: BillingPlan): plan is MeteredPlan {
    return plan === 'free' || plan === 'premium';
}

export function usageCapCents(usage: BillingUsage, plan: BillingPlan): number | null {
    if (usage.capMicros !== null) {
        return Math.round(usage.capMicros / MICROS_PER_CENT);
    }
    return isMetered(plan) ? AI_LIMIT_CENTS[plan] : null;
}
