import type { TFunction } from 'i18next';
import { z } from 'zod';
import type { SupportedLocale } from '@/shared/lib/locale';
import { parsePercentInput } from '../../lib/parse-percent-input';
import { freeBpsOf, type ShareTexts } from '../lib/goal-holdings';
import { hasMonth, isAfterThisMonth, isPartialMonth, sameMonth, type YearMonth } from '../lib/goal-month';
import { GOAL_KIND, MAX_GOAL_NAME_LENGTH, type GoalKind } from '../types';

export interface GoalFormInput {
    kind: GoalKind | null;
    name: string;
    targetMinor: number | null;
    month: string;
    year: string;
    manualMinor: number | null;
    holder: string;
    reserveMonths: number;
    autoSource: boolean;
    shares: ShareTexts;
}

export interface GoalSchemaContext {
    readonly today: string;
    readonly originalDate: string | null;
    readonly locale: SupportedLocale;
    readonly usedBps: ReadonlyMap<string, number>;
}

function shareMessage(text: string, key: string, context: GoalSchemaContext, t: TFunction<'portfolioGoals'>): string | null {
    const bps: number | null = parsePercentInput(text, context.locale);
    if (bps === null || bps === 0) {
        return t('form.errors.shareInvalid');
    }
    return bps > freeBpsOf(context.usedBps, key) ? t('form.errors.shareOverFree') : null;
}

function addShareIssues(input: GoalFormInput, context: GoalSchemaContext, t: TFunction<'portfolioGoals'>, issues: z.RefinementCtx): void {
    if (input.kind === GOAL_KIND.emergencyReserve && input.autoSource) {
        return;
    }
    for (const [key, text] of Object.entries(input.shares)) {
        const message: string | null = text.trim() === '' ? null : shareMessage(text, key, context, t);
        if (message !== null) {
            issues.addIssue({ code: 'custom', message, path: ['shares', key] });
        }
    }
}

export function dateMessage(input: GoalFormInput, context: GoalSchemaContext, t: TFunction<'portfolioGoals'>): string | null {
    const value: YearMonth = { month: input.month, year: input.year };
    if (isPartialMonth(value)) {
        return t('form.errors.datePartial');
    }
    if (!hasMonth(value)) {
        return input.kind === GOAL_KIND.emergencyReserve ? null : t('form.errors.dateRequired');
    }
    if (sameMonth(context.originalDate, value)) {
        return null;
    }
    return isAfterThisMonth(value, context.today) ? null : t('form.errors.datePast');
}

export function createGoalSchema(t: TFunction<'portfolioGoals'>, context: GoalSchemaContext): z.ZodType<GoalFormInput> {
    return z
        .object({
            kind: z.enum(['emergency_reserve', 'travel', 'car', 'home_down_payment', 'other']).nullable(),
            name: z
                .string()
                .trim()
                .min(1, t('form.errors.nameRequired'))
                .max(MAX_GOAL_NAME_LENGTH, t('form.errors.nameTooLong', { max: MAX_GOAL_NAME_LENGTH })),
            targetMinor: z
                .number()
                .nullable()
                .refine((value: number | null): boolean => value !== null && value > 0, { message: t('form.errors.targetRequired') }),
            month: z.string(),
            year: z.string(),
            manualMinor: z.number().int().min(0).nullable(),
            holder: z.string(),
            reserveMonths: z.number(),
            autoSource: z.boolean(),
            shares: z.record(z.string(), z.string())
        })
        .superRefine((input: GoalFormInput, issues: z.RefinementCtx): void => {
            const message: string | null = dateMessage(input, context, t);
            if (message !== null) {
                issues.addIssue({ code: 'custom', message, path: ['month'] });
            }
            addShareIssues(input, context, t, issues);
        });
}
