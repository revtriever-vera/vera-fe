import { describe, expect, it } from 'vitest';
import { sessionUser } from '../../../test/fixtures/auth';
import { modulesOf } from './use-modules';

describe('modulesOf', () => {
    it('usa os módulos da sessão', () => {
        expect(modulesOf(sessionUser({ modules: { portfolio: false, spending: true } }))).toEqual({
            modules: { portfolio: false, spending: true },
            known: true
        });
    });

    it('trata como os dois ligados quando a API não mandou os módulos', () => {
        expect(modulesOf(sessionUser({ modules: null }))).toEqual({ modules: { portfolio: true, spending: true }, known: false });
    });

    it('trata como os dois ligados sem sessão', () => {
        expect(modulesOf(null)).toEqual({ modules: { portfolio: true, spending: true }, known: false });
    });
});
