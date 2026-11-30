import type { TFunction } from 'i18next';
import type { z } from 'zod';
import type { SupportedLocale } from '@/shared/lib/locale';
import type { FixedIncomeFormInput } from '../schemas/fixed-income.schema';

export type HintField = 'issuer' | 'name' | 'rate' | 'applied' | 'currency' | 'appliedAt' | 'maturityDate' | 'classId';

const HINT_FIELDS: readonly HintField[] = ['issuer', 'name', 'rate', 'applied', 'currency', 'appliedAt', 'maturityDate', 'classId'];

export function missingFields(schema: z.ZodType<FixedIncomeFormInput>, input: FixedIncomeFormInput): readonly HintField[] {
    const result: z.SafeParseReturnType<FixedIncomeFormInput, FixedIncomeFormInput> = schema.safeParse(input);
    if (result.success) {
        return [];
    }
    const paths: ReadonlySet<string> = new Set<string>(result.error.issues.map((issue: z.ZodIssue): string => String(issue.path[0])));
    return HINT_FIELDS.filter((field: HintField): boolean => paths.has(field));
}

export function submitHint(fields: readonly HintField[], t: TFunction<'portfolioAssets'>, locale: SupportedLocale): string | null {
    if (fields.length === 0) {
        return null;
    }
    const names: readonly string[] = fields.map((field: HintField): string => t(`fixedIncome.hintFields.${field}`));
    return t('fixedIncome.submitHint', { fields: new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' }).format(names) });
}
