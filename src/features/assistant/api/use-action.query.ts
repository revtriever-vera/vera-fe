import { useQuery, useQueryClient, type QueryClient, type UseQueryResult } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { ActionSummary, ActionView } from '../types';
import { assistantKeys } from './assistant-keys';

export function useAction(id: string, enabled: boolean): UseQueryResult<ActionView> {
    return useQuery({
        queryKey: assistantKeys.action(id),
        queryFn: async ({ signal }): Promise<ActionView> =>
            unwrap(await apiClient.GET('/assistant/actions/{id}', { params: { path: { id } }, signal })),
        enabled
    });
}

export function useActionDeadline(action: ActionSummary, detail?: ActionView): ActionSummary {
    const client: QueryClient = useQueryClient();
    const [now, setNow] = useState<number>((): number => Date.now());
    const { id, status } = action;
    const deadline: number = Math.min(Date.parse(action.expiresAt), Date.parse(detail?.expiresAt ?? action.expiresAt));
    useEffect((): (() => void) | undefined => {
        if (status !== 'open' || !Number.isFinite(deadline)) {
            return undefined;
        }
        const timer: number = window.setTimeout(
            (): void => {
                setNow(Date.now());
                void client.invalidateQueries({ queryKey: assistantKeys.action(id) });
                void client.invalidateQueries({ queryKey: assistantKeys.conversation() });
            },
            Math.max(0, deadline - Date.now())
        );
        return (): void => {
            window.clearTimeout(timer);
        };
    }, [client, deadline, id, status]);
    return status === 'open' && now >= deadline ? { ...action, status: 'expired' } : action;
}
