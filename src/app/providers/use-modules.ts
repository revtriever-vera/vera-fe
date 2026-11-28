import type { SessionUser } from './session-context';
import { useSession } from './session-provider';

export type AccountModules = NonNullable<SessionUser['modules']>;

export const ALL_MODULES_ON: AccountModules = { portfolio: true, spending: true };

export interface ModulesState {
    readonly modules: AccountModules;
    readonly known: boolean;
}

export function modulesOf(user: SessionUser | null): ModulesState {
    const modules: AccountModules | null = user?.modules ?? null;
    return modules === null ? { modules: ALL_MODULES_ON, known: false } : { modules, known: true };
}

export function useModules(): ModulesState {
    const { user } = useSession();
    return modulesOf(user);
}
