import { DEBT_KINDS, NET_WORTH_KIND, type NetWorthKind } from '../types';

export function isDebtKind(kind: NetWorthKind): boolean {
    return DEBT_KINDS.has(kind);
}

export function isLinkableKind(kind: NetWorthKind): boolean {
    return isDebtKind(kind) && kind !== NET_WORTH_KIND.cardInstallments;
}
