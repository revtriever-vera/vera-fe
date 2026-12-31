import type { ConnectionView } from '../../types';
import { CONNECTION_STATUS, type ConnectionStatus, type InstitutionView } from '../types';

const RENEWABLE_STATUSES: ReadonlySet<ConnectionStatus> = new Set<ConnectionStatus>([
    CONNECTION_STATUS.expired,
    CONNECTION_STATUS.needsAttention,
    CONNECTION_STATUS.revoked
]);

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

export function findExistingConnectionForBank(connections: readonly ConnectionView[], bankName: string): ConnectionView | null {
    const target: string = normalizeBankName(bankName);
    if (target === '') {
        return null;
    }
    const matches: readonly ConnectionView[] = connections.filter(
        (connection: ConnectionView): boolean => connection.connectorName !== null && normalizeBankName(connection.connectorName) === target
    );
    const renewable: ConnectionView | undefined = matches.find((connection: ConnectionView): boolean =>
        RENEWABLE_STATUSES.has(connection.status)
    );
    if (renewable !== undefined) {
        return renewable;
    }
    const awaiting: ConnectionView | undefined = matches.find(
        (connection: ConnectionView): boolean => connection.status === CONNECTION_STATUS.awaitingAuthorization
    );
    return awaiting ?? matches[0] ?? null;
}

export function needsRenewalPrompt(connection: ConnectionView): boolean {
    return connection.status === CONNECTION_STATUS.expired || connection.status === CONNECTION_STATUS.needsAttention;
}
