import { useId, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useModules, type AccountModules } from '@/app/providers/use-modules';
import { useRole } from '@/app/providers/use-role';
import { Card } from '@/shared/ui/card';
import { Switch } from '@/shared/ui/switch';
import { isLastOn } from '../lib/module-lock';
import { useModuleToggle, type ModuleToggle } from '../lib/use-module-toggle';
import { MODULE_IDS, type ModuleId } from '../types';

type HintKey = 'modules.askEditor' | 'modules.lastOn';

function hintFor(canEdit: boolean, lastOn: boolean): HintKey | null {
    if (!canEdit) {
        return 'modules.askEditor';
    }
    return lastOn ? 'modules.lastOn' : null;
}

interface ModuleRowProps {
    readonly module: ModuleId;
    readonly modules: AccountModules;
    readonly canEdit: boolean;
    readonly toggle: ModuleToggle;
}

function ModuleRow({ module, modules, canEdit, toggle }: ModuleRowProps): ReactElement {
    const { t }: UseTranslationResponse<'settings', undefined> = useTranslation('settings');
    const hintId: string = useId();
    const hint: HintKey | null = hintFor(canEdit, isLastOn(modules, module));
    return (
        <li className="flex items-start justify-between gap-4 py-3">
            <div className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-semibold text-content">{t(`modules.${module}.name`)}</span>
                <span className="text-sm text-content-muted">{t(`modules.${module}.description`)}</span>
                {hint === null ? null : (
                    <span id={hintId} className="text-xs text-content-muted">
                        {t(hint)}
                    </span>
                )}
            </div>
            <Switch
                checked={modules[module]}
                label={t(`modules.${module}.name`)}
                describedBy={hint === null ? undefined : hintId}
                disabled={hint !== null}
                busy={toggle.pendingModule === module}
                onCheckedChange={(next: boolean): void => {
                    toggle.toggle(module, next);
                }}
            />
        </li>
    );
}

export function ModulesTab(): ReactElement {
    const { t }: UseTranslationResponse<'settings', undefined> = useTranslation('settings');
    const { modules } = useModules();
    const { canEdit } = useRole();
    const toggle: ModuleToggle = useModuleToggle();
    const titleId: string = useId();
    return (
        <Card role="region" aria-labelledby={titleId} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
                <h2 id={titleId} className="text-base font-semibold text-content">
                    {t('modules.title')}
                </h2>
                <p className="text-sm text-content-muted">{t('modules.description')}</p>
            </div>
            <ul className="flex flex-col divide-y divide-border">
                {MODULE_IDS.map((module: ModuleId): ReactElement => (
                    <ModuleRow key={module} module={module} modules={modules} canEdit={canEdit} toggle={toggle} />
                ))}
            </ul>
        </Card>
    );
}
