import { Car, CarFront, CreditCard, Gem, HandCoins, House, Landmark, PiggyBank, Receipt, Umbrella, type LucideIcon } from 'lucide-react';
import type { NetWorthKind } from '../types';

export const KIND_ICONS: Readonly<Record<NetWorthKind, LucideIcon>> = {
    fgts: PiggyBank,
    real_estate: House,
    vehicle: Car,
    pension_pgbl: Umbrella,
    pension_vgbl: Umbrella,
    other_asset: Gem,
    mortgage: Landmark,
    vehicle_loan: CarFront,
    personal_loan: HandCoins,
    card_installments: CreditCard,
    other_debt: Receipt
};
