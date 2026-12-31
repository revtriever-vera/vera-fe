import { describe, expect, it } from 'vitest';
import type { ConnectionView } from '../../types';
import type { InstitutionView } from '../types';
import { connectionView, institutionView } from '../../../../../test/fixtures/spending';
import { filterInstitutions, findExistingConnectionForBank, needsRenewalPrompt, normalizeBankName } from './institution-match';

describe('institution-match', () => {
    it('normaliza acentos e caixa', () => {
        expect(normalizeBankName('  Itaú Unibanco ')).toBe('itau unibanco');
    });

    it('filtra bancos ignorando acentos e maiúsculas', () => {
        const list: readonly InstitutionView[] = [
            institutionView({ id: 1, name: 'Itaú' }),
            institutionView({ id: 2, name: 'Nubank' }),
            institutionView({ id: 3, name: 'Banco do Brasil' })
        ];

        expect(filterInstitutions(list, 'itau').map((item: InstitutionView): string => item.name)).toEqual(['Itaú']);
        expect(filterInstitutions(list, '  ')).toHaveLength(3);
    });

    it('prioriza conexão vencida ou com atenção ao procurar conexão do mesmo banco', () => {
        const active: ConnectionView = connectionView({ id: 'c-active', connectorName: 'Itaú', status: 'active' });
        const expired: ConnectionView = connectionView({ id: 'c-expired', connectorName: 'Itaú', status: 'expired' });
        const awaiting: ConnectionView = connectionView({ id: 'c-awaiting', connectorName: 'Nubank', status: 'awaiting_authorization' });

        expect(findExistingConnectionForBank([active, expired], 'Itau')?.id).toBe('c-expired');
        expect(findExistingConnectionForBank([active, awaiting], 'Nubank')?.id).toBe('c-awaiting');
        expect(findExistingConnectionForBank([active], 'Itaú')?.id).toBe('c-active');
        expect(findExistingConnectionForBank([active], 'Bradesco')).toBeNull();
    });

    it('identifica conexões que oferecem autorizar de novo', () => {
        expect(needsRenewalPrompt(connectionView({ status: 'expired' }))).toBe(true);
        expect(needsRenewalPrompt(connectionView({ status: 'needs_attention' }))).toBe(true);
        expect(needsRenewalPrompt(connectionView({ status: 'active' }))).toBe(false);
        expect(needsRenewalPrompt(connectionView({ status: 'revoked' }))).toBe(false);
    });
});
