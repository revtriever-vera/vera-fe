import { describe, expect, it } from 'vitest';
import { isLastOn } from './module-lock';

describe('isLastOn', () => {
    it('trava o único módulo ligado', () => {
        expect(isLastOn({ portfolio: true, spending: false }, 'portfolio')).toBe(true);
        expect(isLastOn({ portfolio: false, spending: true }, 'spending')).toBe(true);
    });

    it('não trava o módulo desligado, que sempre pode ser ligado', () => {
        expect(isLastOn({ portfolio: true, spending: false }, 'spending')).toBe(false);
    });

    it('com os dois ligados nenhum fica travado', () => {
        expect(isLastOn({ portfolio: true, spending: true }, 'portfolio')).toBe(false);
        expect(isLastOn({ portfolio: true, spending: true }, 'spending')).toBe(false);
    });
});
