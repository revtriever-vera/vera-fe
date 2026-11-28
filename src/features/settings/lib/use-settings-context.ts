import { useModules } from '@/app/providers/use-modules';
import type { SettingsTabContext } from '../types';
import { useSettingsMode, type SettingsModeState } from './use-settings-mode';

export interface SettingsContextState {
    readonly context: SettingsTabContext;
    readonly ready: boolean;
}

export function useSettingsContext(): SettingsContextState {
    const { mode, ready }: SettingsModeState = useSettingsMode();
    const { known } = useModules();
    return { context: { mode, modulesKnown: known }, ready };
}
