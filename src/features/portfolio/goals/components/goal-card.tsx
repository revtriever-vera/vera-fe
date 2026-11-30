import { useId, useState, type ReactElement } from 'react';
import { ChevronDown } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Explain } from '@/shared/lib/explain/explain';
import { EXPLAIN_POINTS } from '@/shared/lib/explain/explain-topic.types';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { RichBalloon } from '@/shared/ui/tooltip';
import { formatGoalMonth } from '../lib/format-goal-date';
import { progressPercent } from '../lib/goal-progress';
import { GOAL_BASE_CURRENCY, GOAL_STATUS, type GoalView } from '../types';
import { GoalDetails } from './goal-card-details';
import { GoalCardTip } from './goal-card-tip';
import { EditGoalLink } from './edit-goal-link';
import { GoalProgressBar } from './goal-progress-bar';
import { GoalStatusBadge } from './goal-status-badge';

function CardTop({ goal }: { readonly goal: GoalView }): ReactElement {
    return (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-1">
            <h3 className="min-w-0 max-w-full flex-1 break-words text-base font-semibold">{goal.name}</h3>
            <div className="flex shrink-0 items-center gap-2">
                <GoalStatusBadge status={goal.status} />
                {goal.status === GOAL_STATUS.behind ? (
                    <Explain topic={{ trigger: 'goal_behind', classKey: null }} point={EXPLAIN_POINTS.goalBehind} tone="caution" />
                ) : null}
                <EditGoalLink goalId={goal.id} name={goal.name} />
            </div>
        </div>
    );
}

function CardMain({ goal, open }: { readonly goal: GoalView; readonly open: boolean }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioGoals', undefined> = useTranslation('portfolioGoals');
    const locale: SupportedLocale = useLocale();
    const money = (minor: number): string => formatCurrency(minor, GOAL_BASE_CURRENCY, locale);
    const due: string = goal.targetDate === null ? t('card.noDate') : t('card.until', { date: formatGoalMonth(goal.targetDate, locale) });
    return (
        <>
            <span aria-hidden="true" className="block">
                <GoalProgressBar
                    label={t('card.progress', { name: goal.name })}
                    percent={progressPercent(goal.balanceMinor, goal.targetMinor)}
                    status={goal.status}
                />
            </span>
            <span className="numeric flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-sm text-content-muted">
                <span>{t('card.saved', { balance: money(goal.balanceMinor), target: money(goal.targetMinor) })}</span>
                <span className="inline-flex items-center gap-1.5 text-xs">
                    {due}
                    <ChevronDown
                        aria-hidden="true"
                        className={cn(
                            'size-3.5 text-content-subtle transition-transform motion-reduce:transition-none',
                            open && 'rotate-180'
                        )}
                    />
                </span>
            </span>
        </>
    );
}

export function GoalCard({ goal }: { readonly goal: GoalView }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioGoals', undefined> = useTranslation('portfolioGoals');
    const [open, setOpen] = useState<boolean>(false);
    const detailsId: string = useId();
    const toggle = (): void => {
        setOpen(!open);
    };
    return (
        <li className="surface-card flex min-w-0 flex-col gap-2.5 px-4 pt-4 pb-3">
            <CardTop goal={goal} />
            <RichBalloon content={<GoalCardTip goal={goal} />} onActivate={toggle} suppressed={open}>
                <button
                    type="button"
                    aria-expanded={open}
                    aria-label={t('card.details', { name: goal.name })}
                    aria-controls={detailsId}
                    className="flex w-full flex-col gap-2 rounded-control px-1 py-2 text-start transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent aria-expanded:bg-surface-muted motion-reduce:transition-none"
                >
                    <CardMain goal={goal} open={open} />
                </button>
            </RichBalloon>
            <GoalDetails goal={goal} id={detailsId} hidden={!open} />
        </li>
    );
}
