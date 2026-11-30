import { describe, expect, it } from 'vitest';
import { cn } from './cn';

describe('cn', () => {
    it('junta classes truthy e ignora falsy', () => {
        const showB: boolean = Boolean(0);
        expect(cn('a', showB && 'b', undefined, 'c')).toBe('a c');
    });

    it('resolves a tailwind conflict keeping the last class', () => {
        expect(cn('p-2', 'p-4')).toBe('p-4');
    });

    it('resolve o conflito entre um token de espaçamento e um valor da escala', () => {
        expect(cn('gap-section', 'gap-8')).toBe('gap-8');
        expect(cn('px-page-x', 'px-0')).toBe('px-0');
    });
});
