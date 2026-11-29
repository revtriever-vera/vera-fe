import type { ReactElement } from 'react';
import { useNavigate, type UseNavigateResult } from '@tanstack/react-router';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { useModuleToggle, type ModuleToggle } from '../lib/use-module-toggle';
import type { ModuleId } from '../types';

export interface ModuleTurnOnButtonProps {
    readonly module: ModuleId;
}

function goToSetup(navigate: UseNavigateResult<string>, module: ModuleId): void {
    if (module === 'portfolio') {
        void navigate({ to: '/portfolio/get-started' });
        return;
    }
    void navigate({ to: '/settings/$tab', params: { tab: 'banks' }, search: { import: true } });
}

export function ModuleTurnOnButton({ module }: ModuleTurnOnButtonProps): ReactElement {
    const { t }: UseTranslationResponse<'settings', undefined> = useTranslation('settings');
    const toggle: ModuleToggle = useModuleToggle();
    const navigate: UseNavigateResult<string> = useNavigate();
    return (
        <Button
            variant="secondary"
            loading={toggle.pendingModule === module}
            onClick={(): void => {
                toggle.toggle(module, true, (): void => {
                    goToSetup(navigate, module);
                });
            }}
        >
            {t(`modules.${module}.turnOn`)}
        </Button>
    );
}
