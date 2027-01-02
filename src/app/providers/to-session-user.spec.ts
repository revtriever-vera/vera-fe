import { describe, expect, it } from 'vitest';
import type { SessionUser } from './session-context';
import { toSessionUser, type IdentityFields } from './to-session-user';

const IDENTITY: IdentityFields = {
    userId: 'u1',
    companyId: 'c1',
    name: 'Nome',
    email: 'a@example.com',
    role: 'owner',
    locale: 'pt-BR',
    preferredLocale: null,
    loginProvider: 'google',
    companyName: 'Empresa',
    modules: { portfolio: true, spending: false }
};

describe('toSessionUser', () => {
    it('renomeia userId para id e preserva os demais campos', () => {
        const user: SessionUser = toSessionUser(IDENTITY);

        expect(user).toEqual({
            id: 'u1',
            companyId: 'c1',
            name: 'Nome',
            email: 'a@example.com',
            role: 'owner',
            locale: 'pt-BR',
            preferredLocale: null,
            loginProvider: 'google',
            companyName: 'Empresa',
            modules: { portfolio: true, spending: false },
            newVeraEnabled: false
        });
    });

    it('guarda null quando a API ainda não manda os módulos', () => {
        const { modules: _ignored, ...withoutModules }: IdentityFields = IDENTITY;

        expect(toSessionUser(withoutModules).modules).toBeNull();
    });

    it('liga a nova Vera somente quando o campo vem true', () => {
        expect(toSessionUser({ ...IDENTITY, newVeraEnabled: true }).newVeraEnabled).toBe(true);
        expect(toSessionUser({ ...IDENTITY, newVeraEnabled: false }).newVeraEnabled).toBe(false);
        expect(toSessionUser(IDENTITY).newVeraEnabled).toBe(false);
    });
});
