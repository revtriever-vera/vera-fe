import type { ReactElement } from 'react';
import { useWatch } from 'react-hook-form';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { formatShareBps } from '../../lib/format-bps';
import type { ReservePick, ReserveSplit } from '../lib/reserve-source';
import type { GoalFormState } from '../lib/use-goal-form';
import { GOAL_BASE_CURRENCY } from '../types';

interface LeadInput {
    readonly split: ReserveSplit;
    readonly target: number | null;
    readonly manual: number | null;
    readonly money: (minor: number) => string;
}

function leadOf(t: UseTranslationResponse<'portfolioGoals', undefined>['t'], { split, target, manual, money }: LeadInput): string {
    if (target === null || target <= 0) {
        return t('form.source.leadEmpty', { available: money(split.availableMinor) });
    }
    return split.takenMinor + (manual ?? 0) >= target
        ? t('form.source.leadFull', { target: money(split.takenMinor) })
        : t('form.source.leadPartial', { total: money(split.takenMinor) });
}

function PickRow({ pick, money }: { readonly pick: ReservePick; readonly money: (minor: number) => string }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioGoals', undefined> = useTranslation('portfolioGoals');
    const locale: SupportedLocale = useLocale();
    const detail: string =
        pick.shareBps > 0
            ? t('form.source.take', { amount: money(pick.takenMinor), share: formatShareBps(pick.shareBps, locale, 0) })
            : t('form.source.notNeeded', { free: money(pick.freeMinor) });
    return (
        <li className="flex items-baseline justify-between gap-3 py-1.5 text-xs">
            <span className="min-w-0">{pick.holding.name}</span>
            <span className="numeric shrink-0 text-end text-content-muted">{detail}</span>
        </li>
    );
}

export function ReserveAutoList({ state }: { readonly state: GoalFormState }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioGoals', undefined> = useTranslation('portfolioGoals');
    const locale: SupportedLocale = useLocale();
    const target: number | null = useWatch({ control: state.form.control, name: 'targetMinor' });
    const manual: number | null = useWatch({ control: state.form.control, name: 'manualMinor' });
    const money = (minor: number): string => formatCurrency(minor, GOAL_BASE_CURRENCY, locale);
    const split: ReserveSplit = state.reserve.split;
    return (
        <>
            <p className="text-xs text-content-muted">{leadOf(t, { split, target, manual, money })}</p>
            {target === null || target <= 0 ? null : (
                <ul className="flex flex-col divide-y divide-border">
                    {split.picks.map((pick: ReservePick): ReactElement => (
                        <PickRow key={pick.key} pick={pick} money={money} />
                    ))}
                </ul>
            )}
            {manual === null || manual <= 0 ? null : (
                <p className="text-xs text-content-muted">{t('form.source.manualExtra', { amount: money(manual) })}</p>
            )}
        </>
    );
}
