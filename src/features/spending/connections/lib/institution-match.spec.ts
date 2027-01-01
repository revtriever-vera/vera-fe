import { describe, expect, it } from 'vitest';
import type { ConnectionView } from '../../types';
import type { InstitutionView } from '../types';
import { connectionView, institutionView } from '../../../../../test/fixtures/spending';
import { filterInstitutions, findExistingConnectionForBank, normalizeBankName } from './institution-match';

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

    it('prioriza renovável, depois aguardando, depois ativa e por último revogada ou sem Item', () => {
        const revoked: ConnectionView = connectionView({ id: 'c-revoked', connectorName: 'Itaú', status: 'revoked' });
        const noItem: ConnectionView = connectionView({
            id: 'c-no-item',
            connectorName: 'Itaú',
            status: 'needs_attention',
            statusReason: 'item_not_found'
        });
        const ownerMismatch: ConnectionView = connectionView({
            id: 'c-mismatch',
            connectorName: 'Itaú',
            status: 'needs_attention',
            statusReason: 'item_owner_mismatch'
        });
        const active: ConnectionView = connectionView({ id: 'c-active', connectorName: 'Itaú', status: 'active' });
        const awaiting: ConnectionView = connectionView({ id: 'c-awaiting', connectorName: 'Itaú', status: 'awaiting_authorization' });
        const expired: ConnectionView = connectionView({ id: 'c-expired', connectorName: 'Itaú', status: 'expired' });
        const attention: ConnectionView = connectionView({
            id: 'c-attention',
            connectorName: 'Itaú',
            status: 'needs_attention',
            statusReason: 'login_error'
        });

        expect(findExistingConnectionForBank([revoked, expired], 'Itau')?.id).toBe('c-expired');
        expect(findExistingConnectionForBank([revoked, active], 'Itaú')?.id).toBe('c-active');
        expect(findExistingConnectionForBank([noItem, active], 'Itaú')?.id).toBe('c-active');
        expect(findExistingConnectionForBank([ownerMismatch, awaiting], 'Itaú')?.id).toBe('c-awaiting');
        expect(findExistingConnectionForBank([active, awaiting], 'Itaú')?.id).toBe('c-awaiting');
        expect(findExistingConnectionForBank([awaiting, attention], 'Itaú')?.id).toBe('c-attention');
        expect(findExistingConnectionForBank([revoked], 'Itaú')?.id).toBe('c-revoked');
        expect(findExistingConnectionForBank([noItem], 'Itaú')?.id).toBe('c-no-item');
        expect(findExistingConnectionForBank([active], 'Bradesco')).toBeNull();
    });

    it('deixa expirada nunca autorizada abaixo de renovável, aguardando e ativa', () => {
        const expiredUnfinished: ConnectionView = connectionView({
            id: 'c-expired-new',
            connectorName: 'Itaú',
            status: 'expired',
            lastSuccessAt: null,
            accounts: []
        });
        const expiredWithHistory: ConnectionView = connectionView({ id: 'c-expired', connectorName: 'Itaú', status: 'expired' });
        const awaiting: ConnectionView = connectionView({ id: 'c-awaiting', connectorName: 'Itaú', status: 'awaiting_authorization' });
        const active: ConnectionView = connectionView({ id: 'c-active', connectorName: 'Itaú', status: 'active' });

        expect(findExistingConnectionForBank([expiredUnfinished, expiredWithHistory], 'Itaú')?.id).toBe('c-expired');
        expect(findExistingConnectionForBank([expiredUnfinished, awaiting], 'Itaú')?.id).toBe('c-awaiting');
        expect(findExistingConnectionForBank([expiredUnfinished, active], 'Itaú')?.id).toBe('c-active');
    });
});
