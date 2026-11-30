import type { SupportedLocale } from '@/shared/lib/locale';
import { bpsToInput } from '../../lib/parse-percent-input';
import { HOLDER_ALL, holderBody, holderValueOf } from '../../lib/holder-filter';
import type { PeopleState } from '../../lib/people-context';
import type { GoalFormInput } from '../schemas/goal.schema';
import {
    DEFAULT_RESERVE_MONTHS,
    GOAL_KIND,
    type CreateGoalBody,
    type GoalHoldingBody,
    type GoalHoldingView,
    type GoalKind,
    type GoalView,
    type UpdateGoalBody
} from '../types';
import { bodyHoldings, holdingKey, sameHoldings, sharesFromHoldings } from './goal-holdings';
import { NO_MONTH, targetDateOf, yearMonthOf } from './goal-month';

export function emptyFormValues(kind: GoalKind | null, name: string): GoalFormInput {
    return {
        kind,
        name,
        targetMinor: null,
        ...NO_MONTH,
        manualMinor: null,
        holder: HOLDER_ALL,
        reserveMonths: DEFAULT_RESERVE_MONTHS,
        autoSource: true,
        shares: {}
    };
}

function counted(holdings: readonly GoalHoldingView[]): readonly GoalHoldingView[] {
    return holdings.filter((item: GoalHoldingView): boolean => !item.removed && !item.ignored);
}

export function formValuesOf(goal: GoalView, locale: SupportedLocale): GoalFormInput {
    return {
        kind: goal.kind,
        name: goal.name,
        targetMinor: goal.targetMinor,
        ...yearMonthOf(goal.targetDate),
        manualMinor: goal.manualMinor === 0 ? null : goal.manualMinor,
        holder: holderValueOf(goal.holderUserId),
        reserveMonths: goal.reserve?.months ?? DEFAULT_RESERVE_MONTHS,
        autoSource: false,
        shares: sharesFromHoldings(counted(goal.holdings), (bps: number): string => bpsToInput(bps, locale))
    };
}

export function isReserve(values: Pick<GoalFormInput, 'kind'>): boolean {
    return values.kind === GOAL_KIND.emergencyReserve;
}

export interface ReserveSource {
    readonly auto: readonly GoalHoldingBody[];
    readonly dailyKeys: ReadonlySet<string>;
}

export function holdingsOf(values: GoalFormInput, locale: SupportedLocale, source: ReserveSource): GoalHoldingBody[] {
    if (!isReserve(values)) {
        return bodyHoldings(values.shares, locale);
    }
    if (values.autoSource) {
        return [...source.auto];
    }
    return bodyHoldings(values.shares, locale).filter((item: GoalHoldingBody): boolean =>
        source.dailyKeys.has(holdingKey(item.kind, item.holdingId))
    );
}

export function createBody(values: GoalFormInput, people: PeopleState, locale: SupportedLocale, source: ReserveSource): CreateGoalBody {
    const kind: GoalKind = values.kind ?? GOAL_KIND.other;
    return {
        kind,
        name: values.name.trim(),
        targetMinor: values.targetMinor ?? 0,
        targetDate: targetDateOf(values, null),
        manualMinor: values.manualMinor ?? 0,
        ...holderBody(values.holder, people.multi),
        ...(kind === GOAL_KIND.emergencyReserve ? { reserveMonths: values.reserveMonths } : {}),
        holdings: holdingsOf(values, locale, source)
    };
}

function scalarChanges(goal: GoalView, values: GoalFormInput): UpdateGoalBody {
    const name: string = values.name.trim();
    const manual: number = values.manualMinor ?? 0;
    const targetDate: string | null = targetDateOf(values, goal.targetDate);
    return {
        ...(name === goal.name ? {} : { name }),
        ...(values.targetMinor === goal.targetMinor ? {} : { targetMinor: values.targetMinor ?? 0 }),
        ...(targetDate === goal.targetDate ? {} : { targetDate }),
        ...(manual === goal.manualMinor ? {} : { manualMinor: manual })
    };
}

function holderChange(goal: GoalView, values: GoalFormInput, people: PeopleState): UpdateGoalBody {
    return people.multi && values.holder !== holderValueOf(goal.holderUserId) ? holderBody(values.holder, people.multi) : {};
}

function holdingsChange(goal: GoalView, next: readonly GoalHoldingBody[]): UpdateGoalBody {
    const current: GoalHoldingBody[] = counted(goal.holdings).map((item: GoalHoldingView): GoalHoldingBody => ({
        kind: item.kind,
        holdingId: item.holdingId,
        shareBps: item.shareBps
    }));
    return sameHoldings(next, current) ? {} : { holdings: [...next] };
}

function reserveChange(goal: GoalView, values: GoalFormInput): UpdateGoalBody {
    if (goal.kind !== GOAL_KIND.emergencyReserve) {
        return {};
    }
    const moved: boolean = goal.reserve === null ? values.targetMinor !== goal.targetMinor : goal.reserve.months !== values.reserveMonths;
    return moved ? { reserveMonths: values.reserveMonths } : {};
}

export function updateBody(
    goal: GoalView,
    values: GoalFormInput,
    people: PeopleState,
    locale: SupportedLocale,
    source: ReserveSource
): UpdateGoalBody {
    return {
        ...scalarChanges(goal, values),
        ...holderChange(goal, values, people),
        ...holdingsChange(goal, holdingsOf(values, locale, source)),
        ...reserveChange(goal, values)
    };
}
