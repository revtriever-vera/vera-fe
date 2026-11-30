import type { ReactElement } from 'react';
import { TriangleAlert } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { formatShareBps, formatTargetBps } from '../../lib/format-bps';
import { useClassLabel, type ClassLabel } from '../../lib/use-class-label';
import { isAboveTarget, type ContributionRow } from '../lib/contribution-rows';

export function AboveTargetNote({ row }: { readonly row: ContributionRow | undefined }): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const locale: SupportedLocale = useLocale();
    const label: ClassLabel = useClassLabel();
    if (row === undefined || !isAboveTarget(row)) {
        return null;
    }
    return (
        <p className="flex items-start gap-2 rounded-control bg-caution-soft px-3 py-2 text-xs text-caution">
            <TriangleAlert aria-hidden="true" className="mt-px size-3.5 shrink-0" />
            <span>
                {t('where.aboveTarget', {
                    name: label(row.systemKey, row.name),
                    share: formatShareBps(row.shareBps, locale),
                    target: formatTargetBps(row.targetBps, locale)
                })}
            </span>
        </p>
    );
}
