import { useMemo } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useWatch, type UseFormReturn } from 'react-hook-form';
import { useHoldings } from '../../api/use-holdings.query';
import type { HoldingView, HoldingsResponse } from '../../types';
import type { GoalFormInput } from '../schemas/goal.schema';
import type { ReserveSource } from './goal-form-values';
import { holdingKey } from './goal-holdings';
import { dailyHoldings, EMPTY_SPLIT, pickBodies, splitReserve, type ReserveSplit } from './reserve-source';

export interface ReserveSourceState {
    readonly holdings: UseQueryResult<HoldingsResponse>;
    readonly daily: readonly HoldingView[];
    readonly split: ReserveSplit;
    readonly source: ReserveSource;
}

const NO_HOLDINGS: readonly HoldingView[] = [];

export function useReserveSource(form: UseFormReturn<GoalFormInput>, usedBps: ReadonlyMap<string, number>): ReserveSourceState {
    const holdings: UseQueryResult<HoldingsResponse> = useHoldings();
    const targetMinor: number | null = useWatch({ control: form.control, name: 'targetMinor' });
    const manualMinor: number | null = useWatch({ control: form.control, name: 'manualMinor' });
    const all: readonly HoldingView[] = holdings.data?.data ?? NO_HOLDINGS;
    const daily: readonly HoldingView[] = useMemo((): readonly HoldingView[] => dailyHoldings(all), [all]);
    const split: ReserveSplit = useMemo(
        (): ReserveSplit => (daily.length === 0 ? EMPTY_SPLIT : splitReserve(targetMinor, manualMinor, daily, usedBps)),
        [daily, targetMinor, manualMinor, usedBps]
    );
    const source: ReserveSource = useMemo(
        (): ReserveSource => ({
            auto: pickBodies(split),
            dailyKeys: new Set<string>(daily.map((holding: HoldingView): string => holdingKey(holding.kind, holding.id)))
        }),
        [split, daily]
    );
    return { holdings, daily, split, source };
}
