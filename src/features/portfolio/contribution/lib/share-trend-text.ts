import type { TFunction } from 'i18next';
import type { SupportedLocale } from '@/shared/lib/locale';
import { formatShareBps, formatTargetBps } from '../../lib/format-bps';
import type { ShareTrend } from './share-trend';

type ContributionT = TFunction<'portfolioContribution'>;
type MonthCount = '1' | '2' | '3' | '4' | '5' | '6';

const WITHIN: Readonly<Record<MonthCount, `trend.within.${MonthCount}`>> = {
    '1': 'trend.within.1',
    '2': 'trend.within.2',
    '3': 'trend.within.3',
    '4': 'trend.within.4',
    '5': 'trend.within.5',
    '6': 'trend.within.6'
};

const LAST_MONTHS: Readonly<Record<MonthCount, `trend.lastMonths.${MonthCount}`>> = {
    '1': 'trend.lastMonths.1',
    '2': 'trend.lastMonths.2',
    '3': 'trend.lastMonths.3',
    '4': 'trend.lastMonths.4',
    '5': 'trend.lastMonths.5',
    '6': 'trend.lastMonths.6'
};

const MONTH_COUNTS: readonly MonthCount[] = ['1', '2', '3', '4', '5', '6'];
const LONGEST: MonthCount = '6';

function monthCount(months: number): MonthCount {
    const index: number = Math.min(MONTH_COUNTS.length, Math.max(1, Math.round(months))) - 1;
    return MONTH_COUNTS[index] ?? LONGEST;
}

function movingKey(trend: ShareTrend): 'trend.fell' | 'trend.fellAboveTarget' | 'trend.rose' | 'trend.roseAboveTarget' {
    if (trend.direction === 'fell') {
        return trend.aboveTarget ? 'trend.fellAboveTarget' : 'trend.fell';
    }
    return trend.aboveTarget ? 'trend.roseAboveTarget' : 'trend.rose';
}

export function shareTrendText(t: ContributionT, trend: ShareTrend, name: string, locale: SupportedLocale): string {
    const count: MonthCount = monthCount(trend.months);
    const to: string = formatShareBps(trend.toBps, locale, 0);
    if (trend.direction === 'stable') {
        return t('trend.stable', { name, to, period: t(LAST_MONTHS[count]) });
    }
    const share: string = formatShareBps(trend.fromBps, locale, 0);
    const from: string = trend.estimated ? t('trend.estimatedShare', { share }) : share;
    const target: string = formatTargetBps(trend.targetBps, locale);
    return t(movingKey(trend), { name, from, to, target, period: t(WITHIN[count]) });
}
