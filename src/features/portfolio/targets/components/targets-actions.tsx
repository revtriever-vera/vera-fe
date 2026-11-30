import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';

export interface TargetsActionsProps {
    readonly canSave: boolean;
    readonly saving: boolean;
    readonly onCancel: (() => void) | null;
    readonly onReset: () => void;
}

export function TargetsActions({ canSave, saving, onCancel, onReset }: TargetsActionsProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioTargets', undefined> = useTranslation('portfolioTargets');
    return (
        <div className="flex flex-wrap gap-2">
            {onCancel === null ? null : (
                <Button type="button" variant="ghost" disabled={saving} onClick={onCancel}>
                    {t('targets.cancel')}
                </Button>
            )}
            <Button type="button" variant="secondary" disabled={saving} onClick={onReset}>
                {t('targets.reset')}
            </Button>
            <Button type="submit" disabled={!canSave} loading={saving}>
                {saving ? t('targets.saving') : t('targets.save')}
            </Button>
        </div>
    );
}
