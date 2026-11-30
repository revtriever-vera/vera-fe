import { describe, expect, it } from 'vitest';
import { billingUsage } from '../../../../test/fixtures/billing';
import { AI_LIMIT_CENTS, aiCredits, usageCapCents } from './plan-limits';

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

describe('aiCredits', () => {
    it('converte o teto em centavos em créditos inteiros, 100 por real', () => {
        expect(aiCredits(AI_LIMIT_CENTS.free)).toBe(500);
        expect(aiCredits(AI_LIMIT_CENTS.premium)).toBe(1000);
        expect(aiCredits(900)).toBe(900);
    });
});
