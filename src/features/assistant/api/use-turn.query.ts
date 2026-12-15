import { useQuery, useQueryClient, type Query, type QueryClient, type UseQueryResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import { TURN_STATUS, type TurnView } from '../types';
import { assistantKeys } from './assistant-keys';

export const TURN_POLL_MS: number = 300;

function isSettled(turn: TurnView | null | undefined): boolean {
    return turn === null || (turn !== undefined && turn.status !== TURN_STATUS.pending);
}

function nextPoll(query: Query<TurnView | null>): number | false {
    return isSettled(query.state.data) ? false : TURN_POLL_MS;
}

export function useTurn(id: string | null): UseQueryResult<TurnView | null> {
    const queryClient: QueryClient = useQueryClient();
    return useQuery({
        queryKey: assistantKeys.turn(id ?? ''),
        queryFn: async ({ signal }): Promise<TurnView | null> => {
            const { data, error, response } = await apiClient.GET('/assistant/turns/{id}', { params: { path: { id: id ?? '' } }, signal });
            const turn: TurnView | null = response.status === 404 ? null : unwrap({ data, error, response });
            if (isSettled(turn)) {
                void queryClient.invalidateQueries({ queryKey: assistantKeys.conversation() });
            }
            return turn;
        },
        enabled: id !== null,
        refetchInterval: nextPoll
    });
}
