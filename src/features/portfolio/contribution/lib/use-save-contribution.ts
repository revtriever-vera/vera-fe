import type { UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import { holderBody } from '../../lib/holder-filter';
import { usePeople, type PeopleState } from '../../lib/people-context';
import type { PositionView } from '../../assets/types';
import { useRecordBuy } from '../api/use-record-buy.mutation';
import type { BuyBody } from '../types';
import type { ContributionPick } from './use-contribution-flow';

export interface SaveContributionInput {
    readonly pick: ContributionPick;
    readonly classId: string;
    readonly quantity: string;
    readonly price: string;
    readonly tradeDate: string;
    readonly holder: string;
}

export interface SaveContribution {
    readonly save: (input: SaveContributionInput) => Promise<PositionView>;
    readonly busy: boolean;
}

export function buyBodyOf({ pick, classId, quantity, price, tradeDate, holder }: SaveContributionInput, multi: boolean): BuyBody {
    const base: BuyBody = { assetId: pick.assetId, tradeDate, quantity, unitPrice: price };
    if (pick.positionId !== null) {
        return { ...base, positionId: pick.positionId };
    }
    return { ...base, classId, ...holderBody(holder, multi) };
}

export function useSaveContribution(): SaveContribution {
    const { multi }: PeopleState = usePeople();
    const buy: UseMutationResult<PositionView, ApiError, BuyBody> = useRecordBuy();
    const save = async (input: SaveContributionInput): Promise<PositionView> => buy.mutateAsync(buyBodyOf(input, multi));
    return { save, busy: buy.isPending };
}
