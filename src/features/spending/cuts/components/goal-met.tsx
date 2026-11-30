import type { ReactElement } from 'react';
import { Link } from '@tanstack/react-router';
import { CircleCheck } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { track } from '@/shared/lib/analytics';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { buttonVariants } from '@/shared/ui/button';
import type { CutsResponse } from '../../types';
import { contributionAmount } from '../lib/contribution-link';
import { formatWholeMajor } from '../lib/format-reais';

const CONTRIBUTE_DIALOG: 'contribute' = 'contribute' as const;

export function GoalMet({ cuts }: { readonly cuts: CutsResponse }): ReactElement | null {
    const { t }: UseTranslationResponse<'spendingCuts', undefined> = useTranslation('spendingCuts');
    const locale: SupportedLocale = useLocale();
    const { canEdit } = useRole();
    const amount: number | null = cuts.status === 'goal_met' ? contributionAmount(cuts.surplusMinor) : null;
    if (amount === null) {
        return null;
    }
    return (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <p className="numeric flex items-center gap-2 text-base font-bold text-positive">
                <CircleCheck className="size-5 shrink-0" aria-hidden="true" />
                {t('met.above', { amount: formatWholeMajor(amount, locale) })}
            </p>
            {canEdit ? (
                <Link
                    to="/net-worth"
                    search={{ open: CONTRIBUTE_DIALOG, amount }}
                    className={buttonVariants({ variant: 'primary' })}
                    onClick={(): void => {
                        track('spending_contribution_shortcut');
                    }}
                >
                    {t('met.contribute')}
                </Link>
            ) : null}
        </div>
    );
}
