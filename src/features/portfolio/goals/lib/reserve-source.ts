import type { HoldingView } from '../../types';
import { FULL_SHARE_BPS, type GoalHoldingBody } from '../types';
import { freeBpsOf, holdingKey } from './goal-holdings';

export interface ReservePick {
    readonly holding: HoldingView;
    readonly key: string;
    readonly shareBps: number;
    readonly takenMinor: number;
    readonly freeMinor: number;
}

export interface ReserveSplit {
    readonly picks: readonly ReservePick[];
    readonly takenMinor: number;
    readonly availableMinor: number;
}

export const EMPTY_SPLIT: ReserveSplit = { picks: [], takenMinor: 0, availableMinor: 0 };

export function dailyHoldings(holdings: readonly HoldingView[]): readonly HoldingView[] {
    return holdings.filter((holding: HoldingView): boolean => holding.dailyLiquidity && holding.valueMinor > 0);
}

function partOf(valueMinor: number, bps: number): number {
    return Math.round((valueMinor * bps) / FULL_SHARE_BPS);
}

function pickOf(holding: HoldingView, used: ReadonlyMap<string, number>, leftMinor: number): ReservePick {
    const key: string = holdingKey(holding.kind, holding.id);
    const freeBps: number = freeBpsOf(used, key);
    const freeMinor: number = Math.floor((holding.valueMinor * freeBps) / FULL_SHARE_BPS);
    const wanted: number = Math.min(freeMinor, Math.max(0, leftMinor));
    const shareBps: number = wanted <= 0 ? 0 : Math.min(freeBps, Math.ceil((wanted * FULL_SHARE_BPS) / holding.valueMinor));
    return { holding, key, shareBps, takenMinor: partOf(holding.valueMinor, shareBps), freeMinor };
}

export function splitReserve(
    targetMinor: number | null,
    manualMinor: number | null,
    holdings: readonly HoldingView[],
    used: ReadonlyMap<string, number>
): ReserveSplit {
    let leftMinor: number = Math.max(0, (targetMinor ?? 0) - (manualMinor ?? 0));
    const picks: ReservePick[] = [];
    for (const holding of dailyHoldings(holdings)) {
        const pick: ReservePick = pickOf(holding, used, leftMinor);
        leftMinor -= pick.takenMinor;
        picks.push(pick);
    }
    return {
        picks,
        takenMinor: picks.reduce((sum: number, pick: ReservePick): number => sum + pick.takenMinor, 0),
        availableMinor: picks.reduce((sum: number, pick: ReservePick): number => sum + pick.freeMinor, 0)
    };
}

export function pickBodies(split: ReserveSplit): GoalHoldingBody[] {
    return split.picks
        .filter((pick: ReservePick): boolean => pick.shareBps > 0)
        .map((pick: ReservePick): GoalHoldingBody => ({ kind: pick.holding.kind, holdingId: pick.holding.id, shareBps: pick.shareBps }));
}
