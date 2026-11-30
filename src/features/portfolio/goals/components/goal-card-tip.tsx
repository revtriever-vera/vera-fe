import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { formatShareBps } from '../../lib/format-bps';
import { formatGoalMonth } from '../lib/format-goal-date';
import { GOAL_BASE_CURRENCY, GOAL_STATUS, type GoalHoldingView, type GoalView } from '../types';
import { countedHoldings } from './goal-card-details';

type Translate = UseTranslationResponse<'portfolioGoals', undefined>['t'];

function headOf(goal: GoalView, t: Translate, money: (minor: number) => string, locale: SupportedLocale): string {
    const date: string = goal.targetDate === null ? '' : formatGoalMonth(goal.targetDate, locale);
    if (goal.status === GOAL_STATUS.done) {
        return t('card.done');
    }
    if (goal.status === GOAL_STATUS.noDate) {
        return t('card.tipNoDate', { remaining: money(goal.remainingMinor) });
    }
    if (goal.status === GOAL_STATUS.overdue) {
        return t('card.overdue', { remaining: money(goal.remainingMinor), date });
    }
    return t('card.tipMonthly', { monthly: money(goal.monthlyMinor), date });
}

function whereOf(goal: GoalView, t: Translate, money: (minor: number) => string, locale: SupportedLocale): string {
    const parts: string[] = countedHoldings(goal).map((holding: GoalHoldingView): string =>
        t('card.holdingShare', { name: holding.name ?? holding.symbol ?? '', share: formatShareBps(holding.shareBps, locale, 0) })
    );
    if (goal.manualMinor > 0) {
        parts.push(t('card.whereManual', { amount: money(goal.manualMinor) }));
    }
    return parts.length === 0
        ? t('card.tipNone')
        : t('card.tipWhere', { where: new Intl.ListFormat(locale, { type: 'unit' }).format(parts) });
}

export function GoalCardTip({ goal }: { readonly goal: GoalView }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioGoals', undefined> = useTranslation('portfolioGoals');
    const locale: SupportedLocale = useLocale();
    const money = (minor: number): string => formatCurrency(minor, GOAL_BASE_CURRENCY, locale);
    return (
        <span className="flex flex-col gap-1">
            <span className="numeric font-semibold">{headOf(goal, t, money, locale)}</span>
            {goal.status === GOAL_STATUS.behind ? (
                <span className="numeric text-content-muted">{t('card.tipPlan', { plan: money(goal.planMonthlyMinor) })}</span>
            ) : null}
            <span className="border-t border-border pt-1">{whereOf(goal, t, money, locale)}</span>
            <span className="text-content-muted">{t('card.tipOpen')}</span>
        </span>
    );
}
