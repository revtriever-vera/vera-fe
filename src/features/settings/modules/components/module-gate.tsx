import type { ReactElement, ReactNode } from 'react';
import { PieChart, Receipt, type LucideIcon } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useModules } from '@/app/providers/use-modules';
import { useRole } from '@/app/providers/use-role';
import { Button } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/empty-state';
import { useModuleToggle, type ModuleToggle } from '../lib/use-module-toggle';
import type { ModuleId } from '../types';

const MODULE_ICON: Readonly<Record<ModuleId, LucideIcon>> = { portfolio: PieChart, spending: Receipt };

function TurnOnAction({ module }: { readonly module: ModuleId }): ReactElement {
    const { t }: UseTranslationResponse<'settings', undefined> = useTranslation('settings');
    const { canEdit } = useRole();
    const toggle: ModuleToggle = useModuleToggle();
    if (!canEdit) {
        return <p className="text-sm font-semibold text-content-muted">{t('modules.askEditorToTurnOn')}</p>;
    }
    return (
        <Button
            loading={toggle.pendingModule === module}
            onClick={(): void => {
                toggle.toggle(module, true);
            }}
        >
            {t(`modules.${module}.turnOn`)}
        </Button>
    );
}

export function ModuleOffNotice({ module }: { readonly module: ModuleId }): ReactElement {
    const { t }: UseTranslationResponse<'settings', undefined> = useTranslation('settings');
    const Icon: LucideIcon = MODULE_ICON[module];
    return (
        <div className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-4 px-page-x py-page-y">
            <h1 className="text-2xl font-extrabold">{t(`modules.${module}.name`)}</h1>
            <EmptyState
                icon={<Icon className="size-6" />}
                title={t(`modules.${module}.noticeTitle`)}
                description={t(`modules.${module}.noticeDescription`)}
                action={<TurnOnAction module={module} />}
            />
        </div>
    );
}

export interface ModuleGateProps {
    readonly module: ModuleId;
    readonly children: ReactNode;
}

export function ModuleGate({ module, children }: ModuleGateProps): ReactElement {
    const { modules } = useModules();
    if (!modules[module]) {
        return <ModuleOffNotice module={module} />;
    }
    return <>{children}</>;
}
