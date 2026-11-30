import { describe, expect, it } from 'vitest';
import { exitPathFor, homePathFor } from './exit-path';

describe('exitPathFor', () => {
    it.each([
        [{ portfolio: true, spending: true }, '/net-worth'],
        [{ portfolio: true, spending: false }, '/net-worth'],
        [{ portfolio: false, spending: true }, '/spending'],
        [{ portfolio: false, spending: false }, '/']
    ])('módulos %o levam a %s', (modules, path: string) => {
        expect(exitPathFor(modules)).toBe(path);
    });
});

describe('homePathFor', () => {
    it.each([
        [{ portfolio: true, spending: true }, '/net-worth'],
        [{ portfolio: true, spending: false }, '/net-worth'],
        [{ portfolio: false, spending: true }, '/spending'],
        [{ portfolio: false, spending: false }, '/net-worth']
    ])('módulos %o abrem %s, nunca a própria raiz', (modules, path: string) => {
        expect(homePathFor(modules)).toBe(path);
    });
});
