import type { ReactElement } from 'react';
import { TriangleAlert } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Disclosure } from '@/shared/ui/disclosure';
import { InfoHint } from '@/shared/ui/info-hint';
import { formatMonthName } from '../../lib/format-month';
import type { CutSuggestion, CutsResponse } from '../../types';
import { cutsBeyondExcess, splitCutRows, type CutRows } from '../lib/cut-rows';
import { formatWhole } from '../lib/format-reais';
import { CutRow } from './cut-row';

function CutsNote({ text, alone = false }: { readonly text: string; readonly alone?: boolean }): ReactElement {
    return (
        <p className={cn('flex items-start gap-2 rounded-control bg-surface-muted px-3 py-2 text-sm text-content-muted', !alone && 'mx-2')}>
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-caution" aria-hidden="true" />
            <span>{text}</span>
        </p>
    );
}

function RowList({
    rows,
    cuts,
    scaleMinor,
    label
}: {
    readonly rows: readonly CutSuggestion[];
    readonly cuts: CutsResponse;
    readonly scaleMinor: number;
    readonly label: string;
}): ReactElement {
    return (
        <ul aria-label={label} className="flex flex-col">
            {rows.map((suggestion: CutSuggestion): ReactElement => (
                <CutRow key={suggestion.categoryId} suggestion={suggestion} cuts={cuts} scaleMinor={scaleMinor} />
            ))}
        </ul>
    );
}

function LimitsTitle({ cuts }: { readonly cuts: CutsResponse }): ReactElement {
    const { t }: UseTranslationResponse<'spendingCuts', undefined> = useTranslation('spendingCuts');
    const locale: SupportedLocale = useLocale();
    const title: string = t('limits.title', { month: formatMonthName(cuts.limitMonth, locale) });
    const info: string = t('limits.info', { count: cuts.averageMonths, month: formatMonthName(cuts.month, locale) });
    return (
        <div className="flex items-center gap-1.5 px-2">
            <h2 id="cuts-limits-title" className="text-base font-bold">
                {title}
            </h2>
            <InfoHint title={title} text={info} />
        </div>
    );
}

function LimitsCard({ cuts }: { readonly cuts: CutsResponse }): ReactElement {
    const { t }: UseTranslationResponse<'spendingCuts', undefined> = useTranslation('spendingCuts');
    const locale: SupportedLocale = useLocale();
    const rows: CutRows = splitCutRows(cuts.suggestions);
    return (
        <section aria-labelledby="cuts-limits-title" className="surface-card flex flex-col gap-2 px-3 pt-4 pb-3">
            <LimitsTitle cuts={cuts} />
            <RowList rows={rows.withCut} cuts={cuts} scaleMinor={rows.scaleMinor} label={t('limits.withCutLabel')} />
            {cutsBeyondExcess(cuts) ? (
                <CutsNote text={t('limits.beyondExcess', { amount: formatWhole(cuts.excessTotalMinor, locale) })} />
            ) : null}
            {rows.rest.length === 0 ? null : (
                <Disclosure label={t('limits.rest', { count: rows.rest.length })} className="px-1">
                    <RowList rows={rows.rest} cuts={cuts} scaleMinor={rows.scaleMinor} label={t('limits.restLabel')} />
                </Disclosure>
            )}
        </section>
    );
}

export function CutsLimits({ cuts }: { readonly cuts: CutsResponse }): ReactElement | null {
    const { t }: UseTranslationResponse<'spendingCuts', undefined> = useTranslation('spendingCuts');
    const locale: SupportedLocale = useLocale();
    if (cuts.status === 'exceeds_flexible') {
        return (
            <CutsNote
                alone
                text={t('limits.exceedsFlexible', {
                    flexible: formatWhole(cuts.flexibleTotalMinor, locale),
                    gap: formatWhole(cuts.gapMinor, locale)
                })}
            />
        );
    }
    if (cuts.status !== 'cut_suggested' || cuts.suggestions.length === 0) {
        return null;
    }
    return <LimitsCard cuts={cuts} />;
}
