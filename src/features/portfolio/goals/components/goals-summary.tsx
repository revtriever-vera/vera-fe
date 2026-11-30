import { Fragment, type ReactElement } from 'react';
import { AlertTriangle, Check, CircleCheck, Clock, Flag, type LucideIcon } from 'lucide-react';
import { Trans, useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { InfoHint } from '@/shared/ui/info-hint';
import { GOAL_BASE_CURRENCY, GOAL_STATUS, type GoalStatus, type GoalsList, type GoalView } from '../types';

type SummaryKey = 'summary.onTrack' | 'summary.behind' | 'summary.overdue' | 'summary.done' | 'summary.noDate';

interface SummaryPart {
    readonly status: GoalStatus;
    readonly key: SummaryKey;
    readonly icon: LucideIcon;
    readonly tone: string;
}

const PARTS: readonly SummaryPart[] = [
    { status: GOAL_STATUS.onTrack, key: 'summary.onTrack', icon: Check, tone: 'text-positive' },
    { status: GOAL_STATUS.behind, key: 'summary.behind', icon: Clock, tone: 'text-caution' },
    { status: GOAL_STATUS.overdue, key: 'summary.overdue', icon: AlertTriangle, tone: 'text-critical' },
    { status: GOAL_STATUS.done, key: 'summary.done', icon: CircleCheck, tone: 'text-positive' },
    { status: GOAL_STATUS.noDate, key: 'summary.noDate', icon: Flag, tone: 'text-content-muted' }
];

export function statusCounts(items: readonly GoalView[]): ReadonlyMap<GoalStatus, number> {
    const counts: Map<GoalStatus, number> = new Map<GoalStatus, number>();
    for (const item of items) {
        counts.set(item.status, (counts.get(item.status) ?? 0) + 1);
    }
    return counts;
}

const BOLD: ReactElement = <b className="font-bold" />;

function Monthly({ amountMinor }: { readonly amountMinor: number }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioGoals', undefined> = useTranslation('portfolioGoals');
    const locale: SupportedLocale = useLocale();
    if (amountMinor <= 0) {
        return <span>{t('summary.nothingMonthly')}</span>;
    }
    return (
        <span>
            <Trans
                i18nKey="summary.monthly"
                ns="portfolioGoals"
                values={{ amount: formatCurrency(amountMinor, GOAL_BASE_CURRENCY, locale) }}
                components={{ b: <b className="numeric font-bold text-content" /> }}
            />
        </span>
    );
}

function Separator(): ReactElement {
    return (
        <span aria-hidden="true" className="text-content-subtle">
            ·
        </span>
    );
}

export function GoalsSummary({ list }: { readonly list: GoalsList }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioGoals', undefined> = useTranslation('portfolioGoals');
    const counts: ReadonlyMap<GoalStatus, number> = statusCounts(list.items);
    const shown: readonly SummaryPart[] = PARTS.filter((part: SummaryPart): boolean => (counts.get(part.status) ?? 0) > 0);
    return (
        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-content-muted">
            <Monthly amountMinor={list.totals.monthlyNeededMinor} />
            {shown.map((part: SummaryPart): ReactElement => {
                const Icon: LucideIcon = part.icon;
                return (
                    <Fragment key={part.status}>
                        <Separator />
                        <span className={cn('inline-flex items-center gap-1 font-semibold', part.tone)}>
                            <Icon aria-hidden="true" className="size-3.5" strokeWidth={2.5} />
                            <Trans i18nKey={part.key} ns="portfolioGoals" count={counts.get(part.status) ?? 0} components={{ b: BOLD }} />
                        </span>
                    </Fragment>
                );
            })}
            <InfoHint title={t('summary.infoTitle')} text={t('summary.info')} />
        </p>
    );
}
