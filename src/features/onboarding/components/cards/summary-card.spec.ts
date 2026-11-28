import { describe, expect, it } from 'vitest';
import { modulesKeyOf } from './summary-card';

describe('modulesKeyOf', () => {
    it('nomeia os módulos escolhidos', () => {
        expect(modulesKeyOf({ portfolio: true, spending: true }, true)).toBe('summaryModulesBoth');
        expect(modulesKeyOf({ portfolio: true, spending: false }, true)).toBe('summaryModulesPortfolio');
        expect(modulesKeyOf({ portfolio: false, spending: true }, true)).toBe('summaryModulesSpending');
        expect(modulesKeyOf({ portfolio: false, spending: false }, true)).toBe('summaryModulesNone');
        expect(modulesKeyOf({ portfolio: true, spending: true }, false)).toBe('summaryModulesNone');
    });
});
