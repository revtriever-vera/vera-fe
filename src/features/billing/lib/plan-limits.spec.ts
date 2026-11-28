import { describe, expect, it } from 'vitest';
import { billingUsage } from '../../../../test/fixtures/billing';
import { AI_LIMIT_CENTS, usageCapCents } from './plan-limits';

describe('usageCapCents', () => {
    it('usa o teto que a API manda, em centavos', () => {
        expect(usageCapCents(billingUsage({ capMicros: 9_000_000 }), 'premium')).toBe(900);
    });

    it('sem teto exposto, usa o limite do plano', () => {
        expect(usageCapCents(billingUsage({ capMicros: null }), 'free')).toBe(AI_LIMIT_CENTS.free);
        expect(usageCapCents(billingUsage({ capMicros: null }), 'premium')).toBe(AI_LIMIT_CENTS.premium);
    });

    it('a auto-hospedada não tem limite de plano', () => {
        expect(usageCapCents(billingUsage({ capMicros: null }), 'self_hosted')).toBeNull();
    });
});
