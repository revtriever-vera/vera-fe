import type { ConnectionView } from '../../types';
import { CONNECTION_STATUS, type InstitutionView } from '../types';
import { canReauthorizeStatus } from './connection-help';

export function normalizeBankName(value: string): string {
    return value
        .normalize('NFD')
        .replaceAll(/[\u0300-\u036f]/g, '')
        .trim()
        .toLowerCase();
}

export function filterInstitutions(institutions: readonly InstitutionView[], query: string): readonly InstitutionView[] {
    const normalized: string = normalizeBankName(query);
    if (normalized === '') {
        return institutions;
    }
    return institutions.filter((institution: InstitutionView): boolean => normalizeBankName(institution.name).includes(normalized));
}

function matchPriority(connection: ConnectionView): number {
    if (canReauthorizeStatus(connection.status, connection.statusReason)) {
        return 0;
    }
    if (connection.status === CONNECTION_STATUS.awaitingAuthorization) {
        return 1;
    }
    if (connection.status === CONNECTION_STATUS.active) {
        return 2;
    }
    return 3;
}

export function findExistingConnectionForBank(connections: readonly ConnectionView[], bankName: string): ConnectionView | null {
    const target: string = normalizeBankName(bankName);
    if (target === '') {
        return null;
    }
    const matches: readonly ConnectionView[] = connections.filter(
        (connection: ConnectionView): boolean => connection.connectorName !== null && normalizeBankName(connection.connectorName) === target
    );
    if (matches.length === 0) {
        return null;
    }
    return (
        [...matches].sort((first: ConnectionView, second: ConnectionView): number => matchPriority(first) - matchPriority(second))[0] ??
        null
    );
}
