import { SYSTEM_CLASS_KEYS, type SystemClassKey } from '../../types';
import type { MaturityItem } from '../types';

const BY_BASIS: Readonly<Record<MaturityItem['basis'], SystemClassKey | null>> = {
    contract: SYSTEM_CLASS_KEYS.fixedIncomePre,
    cdi_projection: SYSTEM_CLASS_KEYS.fixedIncomePost,
    ipca_projection: SYSTEM_CLASS_KEYS.fixedIncomeIpca,
    inflation_only: SYSTEM_CLASS_KEYS.fixedIncomeIpca,
    face_value: null
};

export function maturityClassKey(item: MaturityItem): SystemClassKey | null {
    return BY_BASIS[item.basis];
}
