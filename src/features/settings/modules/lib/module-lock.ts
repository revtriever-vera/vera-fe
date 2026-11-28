import type { AccountModules } from '@/app/providers/use-modules';
import type { ModuleId } from '../types';

export function isLastOn(modules: AccountModules, module: ModuleId): boolean {
    const onCount: number = Object.values(modules).filter(Boolean).length;
    return modules[module] && onCount === 1;
}
