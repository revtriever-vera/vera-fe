import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Badge } from '@/shared/ui/badge';
import { formatShareBps } from '../../lib/format-bps';

export interface EstimatedBadgeProps {
    readonly shareBps?: number;
}

export function EstimatedBadge({ shareBps }: EstimatedBadgeProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const locale: SupportedLocale = useLocale();
    const label: string =
        shareBps === undefined ? t('estimated.badge') : t('estimated.share', { share: formatShareBps(shareBps, locale, 0) });
    return <Badge tone="neutral">{label}</Badge>;
}
