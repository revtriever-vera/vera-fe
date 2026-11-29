import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import { ApiError } from '@/shared/lib/api/api-error';
import { useUpdateModules } from '../api/use-update-modules.mutation';
import type { ModuleChange, ModuleId } from '../types';
import { modulesErrorMessage } from './modules-error-message';

const FORBIDDEN_ROLE: string = 'members.forbidden_role';

export interface ModuleToggle {
    readonly pendingModule: ModuleId | null;
    readonly toggle: (module: ModuleId, enabled: boolean, onDone?: () => void) => void;
}

export function useModuleToggle(): ModuleToggle {
    const { t }: UseTranslationResponse<'settings', undefined> = useTranslation('settings');
    const toast: ToastApi = useToast();
    const mutation: ReturnType<typeof useUpdateModules> = useUpdateModules();
    return {
        pendingModule: mutation.isPending ? mutation.variables.module : null,
        toggle: (module: ModuleId, enabled: boolean, onDone?: () => void): void => {
            const change: ModuleChange = { module, enabled };
            mutation.mutate(change, {
                onSuccess: (): void => {
                    toast.show({ tone: 'positive', title: t(enabled ? `modules.${module}.on` : `modules.${module}.off`) });
                    onDone?.();
                },
                onError: (error: ApiError): void => {
                    if (error instanceof ApiError && error.problem.type === FORBIDDEN_ROLE) {
                        return;
                    }
                    toast.show({ tone: 'critical', title: modulesErrorMessage(t, error) });
                }
            });
        }
    };
}
