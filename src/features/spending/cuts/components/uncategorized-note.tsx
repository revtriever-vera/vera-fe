import type { ReactElement } from 'react';
import { Link } from '@tanstack/react-router';
import { CircleHelp } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import type { CutsResponse } from '../../types';
import { formatWhole } from '../lib/format-reais';

export function UncategorizedNote({ cuts }: { readonly cuts: CutsResponse }): ReactElement | null {
    const { t }: UseTranslationResponse<'spendingCuts', undefined> = useTranslation('spendingCuts');
    const locale: SupportedLocale = useLocale();
    if (cuts.uncategorizedMinor <= 0) {
        return null;
    }
    return (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-control bg-caution-soft px-3 py-2 text-sm text-content">
            <CircleHelp className="size-4 shrink-0 text-caution" aria-hidden="true" />
            <span>{t('uncategorized.text', { amount: formatWhole(cuts.uncategorizedMinor, locale) })}</span>
            <Link
                to="/spending/transactions"
                search={{ month: cuts.month, uncategorized: true }}
                className="font-semibold text-content underline underline-offset-2 hover:text-content-muted"
            >
                {t('uncategorized.action')}
            </Link>
        </p>
    );
}
