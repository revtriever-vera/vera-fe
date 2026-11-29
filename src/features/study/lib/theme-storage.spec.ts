import { afterEach, describe, expect, it, vi } from 'vitest';
import { readStoredTheme, writeStoredTheme } from './theme-storage';

afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
});

describe('tema lembrado', () => {
    it('guarda e lê o último tema', () => {
        writeStoredTheme('fgc');

        expect(readStoredTheme()).toBe('fgc');
    });

    it('sem nada guardado devolve null', () => {
        expect(readStoredTheme()).toBeNull();
    });

    it('com o armazenamento bloqueado não quebra', () => {
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
            throw new Error('blocked');
        });
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new Error('blocked');
        });

        expect(() => {
            writeStoredTheme('fgc');
        }).not.toThrow();
        expect(readStoredTheme()).toBeNull();
    });
});
