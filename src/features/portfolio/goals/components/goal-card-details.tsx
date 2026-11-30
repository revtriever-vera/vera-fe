import type { ReactElement, ReactNode } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { formatShareBps } from '../../lib/format-bps';
import { personName } from '../../lib/holder-filter';
import { usePeople, type PeopleState } from '../../lib/people-context';
import { formatGoalMonth } from '../lib/format-goal-date';
import { signedDelta } from '../lib/goal-progress';
import { GOAL_BASE_CURRENCY, GOAL_STATUS, type GoalHoldingView, type GoalView } from '../types';

type Translate = UseTranslationResponse<'portfolioGoals', undefined>['t'];
type Money = (minor: number) => string;

interface Row {
    readonly key: string;
    readonly term: string;
    readonly value: ReactNode;
}

function useMoney(): Money {
    const locale: SupportedLocale = useLocale();
    return (minor: number): string => formatCurrency(minor, GOAL_BASE_CURRENCY, locale);
}

export function countedHoldings(goal: GoalView): readonly GoalHoldingView[] {
    return goal.holdings.filter((holding: GoalHoldingView): boolean => !holding.removed && !holding.ignored);
}

function MonthlyValue({ goal, date, money }: { readonly goal: GoalView; readonly date: string; readonly money: Money }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioGoals', undefined> = useTranslation('portfolioGoals');
    return (
        <>
            <b className="numeric">{t('details.monthlyValue', { monthly: money(goal.monthlyMinor), date })}</b>
            {goal.status === GOAL_STATUS.behind ? (
                <span className="block text-caution">{t('details.plan', { plan: money(goal.planMonthlyMinor) })}</span>
            ) : null}
        </>
    );
}

function planRows(goal: GoalView, t: Translate, money: Money, locale: SupportedLocale): readonly Row[] {
    const date: string = goal.targetDate === null ? '' : formatGoalMonth(goal.targetDate, locale);
    const remaining: Row = { key: 'remaining', term: t('details.remaining'), value: money(goal.remainingMinor) };
    if (goal.status === GOAL_STATUS.done) {
        return [{ key: 'status', term: t('details.status'), value: t('details.done') }];
    }
    if (goal.status === GOAL_STATUS.noDate) {
        return [
            remaining,
            { key: 'monthly', term: t('details.monthly'), value: <span className="text-content-muted">{t('details.noDateMonthly')}</span> }
        ];
    }
    if (goal.status === GOAL_STATUS.overdue) {
        return [{ ...remaining, value: t('details.remainingOverdue', { remaining: money(goal.remainingMinor), date }) }];
    }
    return [{ key: 'monthly', term: t('details.monthly'), value: <MonthlyValue goal={goal} date={date} money={money} /> }, remaining];
}

function WhereList({ goal }: { readonly goal: GoalView }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioGoals', undefined> = useTranslation('portfolioGoals');
    const locale: SupportedLocale = useLocale();
    const money: Money = useMoney();
    const linked: readonly GoalHoldingView[] = countedHoldings(goal);
    if (linked.length === 0 && goal.manualMinor === 0 && goal.removedHoldings === 0 && goal.ignoredHoldings === 0) {
        return <span className="text-content-muted">{t('details.none')}</span>;
    }
    return (
        <ul className="flex flex-col gap-0.5">
            {linked.map((holding: GoalHoldingView): ReactElement => (
                <li key={`${holding.kind}:${holding.holdingId}`} className="flex justify-between gap-3">
                    <span className="min-w-0">
                        {t('card.holdingShare', {
                            name: holding.name ?? holding.symbol ?? '',
                            share: formatShareBps(holding.shareBps, locale, 0)
                        })}
                    </span>
                    <span className="shrink-0 text-content-muted">{money(holding.valueMinor ?? 0)}</span>
                </li>
            ))}
            {goal.manualMinor > 0 ? (
                <li className="flex justify-between gap-3">
                    <span>{t('details.whereManual')}</span>
                    <span className="shrink-0 text-content-muted">{money(goal.manualMinor)}</span>
                </li>
            ) : null}
            {goal.removedHoldings > 0 ? (
                <li className="text-content-muted">{t('details.removed', { count: goal.removedHoldings })}</li>
            ) : null}
            {goal.ignoredHoldings > 0 ? <li className="text-caution">{t('details.ignored', { count: goal.ignoredHoldings })}</li> : null}
        </ul>
    );
}

function extraRows(goal: GoalView, t: Translate, money: Money, holder: string | null): readonly Row[] {
    const delta: ReturnType<typeof signedDelta> = goal.monthDeltaMinor === null ? null : signedDelta(goal.monthDeltaMinor);
    const rows: Row[] = [{ key: 'where', term: t('details.where'), value: <WhereList goal={goal} /> }];
    if (delta !== null) {
        const amount: string = money(delta.absMinor);
        rows.push({
            key: 'month',
            term: t('details.month'),
            value: t(delta.sign === 'gain' ? 'details.monthGain' : 'details.monthLoss', { amount })
        });
    }
    if (holder !== null) {
        rows.push({ key: 'holder', term: t('details.holder'), value: holder });
    }
    return rows;
}

function holderLabelOf(goal: GoalView, t: Translate, nameOf: (userId: string) => string): string {
    return goal.holderUserId === null ? t('card.holderAll') : nameOf(goal.holderUserId);
}

export interface GoalDetailsProps {
    readonly goal: GoalView;
    readonly id: string;
    readonly hidden: boolean;
}

export function GoalDetails({ goal, id, hidden }: GoalDetailsProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioGoals', undefined> = useTranslation('portfolioGoals');
    const locale: SupportedLocale = useLocale();
    const money: Money = useMoney();
    const { people, multi }: PeopleState = usePeople();
    const holder: string | null = multi ? holderLabelOf(goal, t, (userId: string): string => personName(people, userId)) : null;
    const rows: readonly Row[] = [...planRows(goal, t, money, locale), ...extraRows(goal, t, money, holder)];
    return (
        <div id={id} hidden={hidden} className="mx-1 border-t border-border pt-3 pb-1 text-xs">
            <dl className="grid grid-cols-1 gap-2.5 min-[480px]:grid-cols-[9rem_minmax(0,1fr)] min-[480px]:gap-x-3 min-[480px]:gap-y-2">
                {rows.map((row: Row): ReactElement => (
                    <div key={row.key} className="contents">
                        <dt className="font-semibold text-content-muted">{row.term}</dt>
                        <dd className="numeric">{row.value}</dd>
                    </div>
                ))}
            </dl>
        </div>
    );
}
