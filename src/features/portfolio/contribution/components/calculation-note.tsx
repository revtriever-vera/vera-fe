import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';

export function CalculationNote(): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    return <p className="text-xs text-content-muted">{t('note.disclaimer')}</p>;
}
