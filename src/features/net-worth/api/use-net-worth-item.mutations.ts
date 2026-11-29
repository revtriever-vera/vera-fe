import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import { apiClient, unwrap, unwrapEmpty } from '@/shared/lib/api/client';
import type { AddNetWorthValueBody, CreateNetWorthItemBody, NetWorthItemDetail, UpdateNetWorthItemBody } from '../types';
import { netWorthKeys } from './net-worth-keys';

export interface AddNetWorthValueInput {
    readonly id: string;
    readonly body: AddNetWorthValueBody;
}

export interface UpdateNetWorthItemInput {
    readonly id: string;
    readonly body: UpdateNetWorthItemBody;
}

function useRefreshNetWorth(): () => Promise<void> {
    const queryClient: QueryClient = useQueryClient();
    return async (): Promise<void> => {
        await queryClient.invalidateQueries({ queryKey: netWorthKeys.all });
    };
}

export function useCreateNetWorthItem(): UseMutationResult<NetWorthItemDetail, ApiError, CreateNetWorthItemBody> {
    const refresh: () => Promise<void> = useRefreshNetWorth();
    return useMutation({
        mutationFn: async (body: CreateNetWorthItemBody): Promise<NetWorthItemDetail> =>
            unwrap(await apiClient.POST('/net-worth/items', { body })),
        onSuccess: refresh
    });
}

export function useAddNetWorthValue(): UseMutationResult<NetWorthItemDetail, ApiError, AddNetWorthValueInput> {
    const refresh: () => Promise<void> = useRefreshNetWorth();
    return useMutation({
        mutationFn: async ({ id, body }: AddNetWorthValueInput): Promise<NetWorthItemDetail> =>
            unwrap(await apiClient.POST('/net-worth/items/{id}/values', { params: { path: { id } }, body })),
        onSuccess: refresh
    });
}

export function useUpdateNetWorthItem(): UseMutationResult<NetWorthItemDetail, ApiError, UpdateNetWorthItemInput> {
    const queryClient: QueryClient = useQueryClient();
    const refresh: () => Promise<void> = useRefreshNetWorth();
    return useMutation({
        mutationFn: async ({ id, body }: UpdateNetWorthItemInput): Promise<NetWorthItemDetail> =>
            unwrap(await apiClient.PATCH('/net-worth/items/{id}', { params: { path: { id } }, body })),
        onSuccess: async (_data: NetWorthItemDetail, { body }: UpdateNetWorthItemInput): Promise<void> => {
            const linked: Promise<void> | null =
                body.recurringSeriesId === undefined ? null : queryClient.invalidateQueries({ queryKey: netWorthKeys.recurring });
            await Promise.all([refresh(), linked]);
        }
    });
}

export function useDeleteNetWorthItem(): UseMutationResult<void, ApiError, string> {
    const refresh: () => Promise<void> = useRefreshNetWorth();
    return useMutation({
        mutationFn: async (id: string): Promise<void> => {
            unwrapEmpty(await apiClient.DELETE('/net-worth/items/{id}', { params: { path: { id } } }));
        },
        onSuccess: refresh
    });
}
