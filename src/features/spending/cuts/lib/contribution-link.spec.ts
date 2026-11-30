import { describe, expect, it } from 'vitest';
import { contributionAmount } from './contribution-link';

describe('contributionAmount', () => {
    it('56.000 centavos viram 560 reais', () => {
        expect(contributionAmount(56000)).toBe(560);
    });

    it('arredonda como o valor mostrado: R$ 81,50 vira 82 e R$ 81,49 vira 81', () => {
        expect(contributionAmount(8150)).toBe(82);
        expect(contributionAmount(8149)).toBe(81);
    });

    it('zero, menos de cinquenta centavos e negativo não geram valor', () => {
        expect(contributionAmount(0)).toBeNull();
        expect(contributionAmount(49)).toBeNull();
        expect(contributionAmount(-100)).toBeNull();
    });
});
