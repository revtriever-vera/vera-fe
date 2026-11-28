import { describe, expect, it } from 'vitest';
import { SETTINGS_MODE, type SettingsTab, type SettingsTabId } from '../types';
import { SETTINGS_TABS, firstSettingsTab, resolveSettingsTab, visibleSettingsTabs } from './settings-tabs';

function ids(mode: 'hosted' | 'self_hosted', modulesKnown: boolean = true): readonly SettingsTabId[] {
    return visibleSettingsTabs({ mode, modulesKnown }).map((tab: SettingsTab): SettingsTabId => tab.id);
}

describe('abas de configurações', () => {
    it('hospedada mostra Plano e uso e esconde Integrações', () => {
        expect(ids(SETTINGS_MODE.hosted)).toEqual(['plan', 'people', 'whatsapp', 'calendar', 'banks', 'modules', 'preferences', 'privacy']);
    });

    it('auto-hospedada mostra Integrações no lugar de Plano e uso', () => {
        expect(ids(SETTINGS_MODE.selfHosted)).toEqual([
            'integrations',
            'people',
            'whatsapp',
            'calendar',
            'banks',
            'modules',
            'preferences',
            'privacy'
        ]);
    });

    it('esconde Módulos quando a API ainda não manda os módulos', () => {
        expect(ids(SETTINGS_MODE.hosted, false)).not.toContain('modules');
        expect(resolveSettingsTab('modules', { mode: SETTINGS_MODE.hosted, modulesKnown: false })).toBe('plan');
    });

    it('a primeira aba depende do modo', () => {
        expect(firstSettingsTab({ mode: SETTINGS_MODE.hosted, modulesKnown: true })).toBe('plan');
        expect(firstSettingsTab({ mode: SETTINGS_MODE.selfHosted, modulesKnown: true })).toBe('integrations');
    });

    it('aba desconhecida ou escondida cai na primeira', () => {
        expect(resolveSettingsTab('banks', { mode: SETTINGS_MODE.hosted, modulesKnown: true })).toBe('banks');
        expect(resolveSettingsTab('nada', { mode: SETTINGS_MODE.hosted, modulesKnown: true })).toBe('plan');
        expect(resolveSettingsTab('integrations', { mode: SETTINGS_MODE.hosted, modulesKnown: true })).toBe('plan');
        expect(resolveSettingsTab('plan', { mode: SETTINGS_MODE.selfHosted, modulesKnown: true })).toBe('integrations');
    });

    it('tem ids únicos', () => {
        expect(new Set(SETTINGS_TABS.map((tab: SettingsTab): string => tab.id)).size).toBe(SETTINGS_TABS.length);
    });
});
