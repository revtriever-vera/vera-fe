import { Car, Flag, House, Plane, ShieldCheck, type LucideIcon } from 'lucide-react';
import { GOAL_KIND, type GoalKind } from '../types';

export const GOAL_ICONS: Readonly<Record<GoalKind, LucideIcon>> = {
    [GOAL_KIND.emergencyReserve]: ShieldCheck,
    [GOAL_KIND.travel]: Plane,
    [GOAL_KIND.car]: Car,
    [GOAL_KIND.homeDownPayment]: House,
    [GOAL_KIND.other]: Flag
};
