import { useQuery, type Query, type UseQueryResult } from '@tanstack/react-query';
import { ApiError } from '@/shared/lib/api/api-error';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import { portfolioKeys } from '../../api/portfolio-keys';
import { buildingPollDelay } from '../lib/building-poll';
import { emptyEvolution } from '../lib/empty-evolution';
import { rangeFromMonth } from '../lib/evolution-range';
import { readySimulation } from '../lib/simulation';
import type { Evolution, EvolutionRange } from '../types';

const NOT_FOUND: number = 404;

async function fetchEvolution(from: string | undefined, signal: AbortSignal): Promise<Evolution> {
    try {
        return unwrap(await apiClient.GET('/portfolio/evolution', { params: { query: from === undefined ? {} : { from } }, signal }));
    } catch (error: unknown) {
        if (error instanceof ApiError && error.status === NOT_FOUND) {
            return emptyEvolution();
        }
        throw error;
    }
}

export function useEvolution(from: string | undefined): UseQueryResult<Evolution> {
    return useQuery({
        queryKey: portfolioKeys.evolutionFrom(from),
        queryFn: ({ signal }): Promise<Evolution> => fetchEvolution(from, signal),
        refetchInterval: (query: Query<Evolution>): number | false => buildingPollDelay(query.state.data, query.state.dataUpdateCount)
    });
}

export function useWeeklyEvolution(range: EvolutionRange): boolean {
    const query: UseQueryResult<Evolution> = useEvolution(rangeFromMonth(range, new Date()));
    return readySimulation(query.data) !== null;
}
