import { formatMonthYear } from '@/shared/lib/format/date';
import { formatCurrency } from '@/shared/lib/format/currency';
import type { SustainProjection, SustainWithOptionalProjection } from '../types';
import type { ExplainBlockContent, ExplainContext, ExplainRow } from './explain-rows';
import { contributionMinor, contributionSource } from './projection-view';
import { formatRate } from './sustain-view';

function yearValue(context: ExplainContext, projection: SustainProjection): string {
    if (projection.state === 'already') {
        return context.t('explainProjection.already');
    }
    if (projection.year === null) {
        return context.t('explainProjection.beyond', { years: projection.horizonYears });
    }
    return String(projection.year);
}

function targetRows(context: ExplainContext, sustain: SustainWithOptionalProjection, rate: string): readonly ExplainRow[] {
    if (sustain.target === null) {
        return [];
    }
    return [
        {
            label: context.t('explainProjection.target', { rate }),
            value: formatCurrency(sustain.target.totalMinor, context.currency, context.locale)
        }
    ];
}

function projectionRows(
    context: ExplainContext,
    sustain: SustainWithOptionalProjection,
    projection: SustainProjection
): readonly ExplainRow[] {
    const { t, locale, currency }: ExplainContext = context;
    const rate: string = formatRate(projection.annualRateBps, locale);
    const source: string = t(`projection.source.${contributionSource(projection)}`);
    return [
        { label: t('explainProjection.netWorth'), value: formatCurrency(sustain.portfolio?.totalMinor ?? 0, currency, locale) },
        { label: t('explainProjection.contribution', { source }), value: formatCurrency(contributionMinor(projection), currency, locale) },
        ...targetRows(context, sustain, rate),
        { label: t('explainProjection.rate'), value: t('explainProjection.rateValue', { rate }) },
        { label: t('explainProjection.year'), value: yearValue(context, projection) }
    ];
}

export function projectionBlock(
    context: ExplainContext,
    sustain: SustainWithOptionalProjection,
    projection: SustainProjection
): ExplainBlockContent {
    const { t, locale }: ExplainContext = context;
    return {
        heading: t('explainProjection.heading'),
        formula: t('explainProjection.formula', { rate: formatRate(projection.annualRateBps, locale) }),
        rows: projectionRows(context, sustain, projection),
        notes: [
            t('explainProjection.start', { month: formatMonthYear(projection.startMonth, locale) }),
            t('explainProjection.today'),
            t('explainProjection.rounding', { years: projection.horizonYears })
        ]
    };
}
