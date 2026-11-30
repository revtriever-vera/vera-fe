import type { ReactElement } from 'react';
import { Check } from 'lucide-react';
import { Trans, useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { formatRateBps } from '../../lib/format-bps';
import { formatMonthName } from '../../lib/format-month';
import type { CutsResponse } from '../../types';
import { formatWhole } from '../lib/format-reais';

const SEPARATOR: string = ' · ';
const STRONG: ReactElement = <strong className="font-bold text-content" />;

function Separator(): ReactElement {
    return (
        <span aria-hidden="true" className="text-border-strong">
            {SEPARATOR}
        </span>
    );
}

function SavedPart({ cuts }: { readonly cuts: CutsResponse }): ReactElement {
    const locale: SupportedLocale = useLocale();
    const values: Readonly<Record<string, string>> = {
        month: formatMonthName(cuts.month, locale),
        amount: formatWhole(cuts.savedMinor, locale),
        rate: cuts.savingsRateBps === null ? '' : formatRateBps(cuts.savingsRateBps, locale)
    };
    return (
        <Trans
            i18nKey={cuts.savingsRateBps === null ? 'goal.savedNoRate' : 'goal.savedWithRate'}
            ns="spendingCuts"
            values={values}
            components={{ strong: STRONG }}
        />
    );
}

function Outcome({ cuts }: { readonly cuts: CutsResponse }): ReactElement {
    const { t }: UseTranslationResponse<'spendingCuts', undefined> = useTranslation('spendingCuts');
    const locale: SupportedLocale = useLocale();
    if (cuts.status === 'goal_met') {
        return (
            <span className="ms-1 inline-flex items-center text-positive">
                <Check className="size-4" strokeWidth={2.75} aria-hidden="true" />
                <span className="sr-only">{t('goal.met')}</span>
            </span>
        );
    }
    return (
        <>
            <Separator />
            <span className="font-bold whitespace-nowrap text-caution">
                {t('goal.missing', { amount: formatWhole(cuts.gapMinor, locale) })}
            </span>
        </>
    );
}

export function GoalResult({ cuts, id }: { readonly cuts: CutsResponse; readonly id: string }): ReactElement {
    const locale: SupportedLocale = useLocale();
    return (
        <p id={id} className="numeric text-sm text-content-muted sm:text-base">
            <Trans
                i18nKey="goal.result"
                ns="spendingCuts"
                values={{ rate: formatRateBps(cuts.goal.bps, locale), amount: formatWhole(cuts.goal.minor, locale) }}
                components={{ strong: STRONG }}
            />
            <Separator />
            <SavedPart cuts={cuts} />
            <Outcome cuts={cuts} />
        </p>
    );
}
