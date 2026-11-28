import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';

export function ComingSoonCard(): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    return (
        <p className="m-0 rounded-card border border-dashed border-border bg-surface px-3 py-2 text-xs text-content-subtle">
            {t('cardSoon')}
        </p>
    );
}
