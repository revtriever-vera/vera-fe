import { toMajorUnits } from '../../lib/format-bps';
import { SPENDING_CURRENCY } from '../../types';

export function contributionAmount(surplusMinor: number): number | null {
    const amount: number = Math.round(toMajorUnits(surplusMinor, SPENDING_CURRENCY));
    return amount > 0 ? amount : null;
}
