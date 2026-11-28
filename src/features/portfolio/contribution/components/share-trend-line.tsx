import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import type { ShareTrend } from '../lib/share-trend';
import { shareTrendText } from '../lib/share-trend-text';

export interface ShareTrendLineProps {
    readonly trend: ShareTrend;
    readonly name: string;
}

export function ShareTrendLine({ trend, name }: ShareTrendLineProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const locale: SupportedLocale = useLocale();
    return <p className="mt-2 text-sm text-pretty text-content-muted">{shareTrendText(t, trend, name, locale)}</p>;
}
