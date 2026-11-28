import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import { useSession } from '@/app/providers/session-provider';
import type { ApiError } from '@/shared/lib/api/api-error';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { ModuleChange, UpdatedModules, UpdateModulesBody } from '../types';
import { modulesKeys } from './modules-keys';

function bodyOf(change: ModuleChange): UpdateModulesBody {
    return { [change.module]: change.enabled };
}

export function useUpdateModules(): UseMutationResult<UpdatedModules, ApiError, ModuleChange> {
    const { user, replaceUser } = useSession();
    return useMutation({
        mutationKey: modulesKeys.update(),
        mutationFn: async (change: ModuleChange): Promise<UpdatedModules> =>
            unwrap(await apiClient.PATCH('/account/modules', { body: bodyOf(change) })),
        onSuccess: (modules: UpdatedModules): void => {
            if (user === null) {
                return;
            }
            replaceUser({ ...user, modules });
        }
    });
}
