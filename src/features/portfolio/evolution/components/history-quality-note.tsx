import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { HistoryQuality } from '../lib/evolution-view-model';

export interface HistoryQualityNoteProps {
    readonly quality: HistoryQuality;
}

export function HistoryQualityNote({ quality }: HistoryQualityNoteProps): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    if (quality.estimatedMonths === 0 && !quality.hasMissing) {
        return null;
    }
    return (
        <footer className="flex flex-col gap-1 text-xs text-content-muted">
            {quality.estimatedMonths > 0 ? <p>{t('quality.estimated', { count: quality.estimatedMonths })}</p> : null}
            {quality.hasMissing ? <p>{t('quality.missing')}</p> : null}
        </footer>
    );
}
