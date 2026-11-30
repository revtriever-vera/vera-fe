import type { UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import { holderBody } from '../../lib/holder-filter';
import { usePeople, type PeopleState } from '../../lib/people-context';
import { useCreatePosition } from '../../assets/api/use-create-position.mutation';
import { useUpdatePosition, type UpdatePositionInput } from '../../assets/api/use-update-position.mutation';
import type { CreatePositionBody, PositionView } from '../../assets/types';
import { addDecimalText } from './decimal-text';
import type { ContributionPick } from './use-contribution-flow';

export interface SaveContributionInput {
    readonly pick: ContributionPick;
    readonly classId: string;
    readonly quantity: string;
    readonly price: string;
    readonly holder: string;
}

export interface SaveContribution {
    readonly save: (input: SaveContributionInput) => Promise<PositionView>;
    readonly busy: boolean;
}

export function useSaveContribution(): SaveContribution {
    const { multi }: PeopleState = usePeople();
    const create: UseMutationResult<PositionView, ApiError, CreatePositionBody> = useCreatePosition();
    const update: UseMutationResult<PositionView, ApiError, UpdatePositionInput> = useUpdatePosition();
    const save = async ({ pick, classId, quantity, price, holder }: SaveContributionInput): Promise<PositionView> => {
        if (pick.positionId !== null) {
            const total: string = addDecimalText(pick.heldQuantity ?? '0', quantity) ?? quantity;
            return update.mutateAsync({ id: pick.positionId, body: { quantity: total } });
        }
        return create.mutateAsync({ assetId: pick.assetId, quantity, classId, averagePrice: price, ...holderBody(holder, multi) });
    };
    return { save, busy: create.isPending || update.isPending };
}
