import type { paths } from '@/shared/lib/api/schema';
import type { AccountModules } from '@/app/providers/use-modules';

export type ModuleId = keyof AccountModules;

export const MODULE_IDS: readonly ModuleId[] = ['portfolio', 'spending'];

export type UpdateModulesBody = NonNullable<paths['/account/modules']['patch']['requestBody']>['content']['application/json'];

export type UpdatedModules = paths['/account/modules']['patch']['responses']['200']['content']['application/json'];

export interface ModuleChange {
    readonly module: ModuleId;
    readonly enabled: boolean;
}
