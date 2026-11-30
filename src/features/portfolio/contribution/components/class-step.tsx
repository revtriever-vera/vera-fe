import { useId, type ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { ApiError } from '@/shared/lib/api/api-error';
import { InfoHint } from '@/shared/ui/info-hint';
import { MoneyInput } from '@/shared/ui/money-input';
import type { Overview } from '../../types';
import { contributionRows, type ContributionRow } from '../lib/contribution-rows';
import { TOO_MANY_REQUESTS, type ContributionSuggestion, type ContributionUnknownClass } from '../types';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { useClassLabel, type ClassLabel } from '../../lib/use-class-label';
import { ClassOptionCard } from './class-option-card';

export interface ClassStepProps {
    readonly overview: Overview;
    readonly suggestion: UseQueryResult<ContributionSuggestion>;
    readonly draftMinor: number | null;
    readonly currency: string;
    readonly focusClassId: string | null;
    readonly onDraft: (minor: number | null) => void;
    readonly onChoose: (classId: string) => void;
}

const HEADROOM: number = 1.15;
const MIN_SCALE_BPS: number = 10000;

function scaleOf(rows: readonly ContributionRow[]): number {
    return rows.reduce((max: number, row: ContributionRow): number => Math.max(max, row.shareBps, row.targetBps), MIN_SCALE_BPS) * HEADROOM;
}

function UnknownClasses({ suggestion }: { readonly suggestion: ContributionSuggestion | undefined }): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const locale: SupportedLocale = useLocale();
    const label: ClassLabel = useClassLabel();
    const unknown: readonly ContributionUnknownClass[] = suggestion?.unknownClasses ?? [];
    if (unknown.length === 0) {
        return null;
    }
    const names: string = new Intl.ListFormat(locale, { type: 'conjunction' }).format(
        unknown.map((item: ContributionUnknownClass): string => label(item.systemKey, item.name))
    );
    return <p className="text-xs text-caution">{t('classes.unknown', { count: unknown.length, names })}</p>;
}

function SuggestionFailure({ error }: { readonly error: Error | null }): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    if (error === null) {
        return null;
    }
    const limited: boolean = error instanceof ApiError && error.problem.status === TOO_MANY_REQUESTS;
    return <p className="text-xs text-caution">{limited ? t('classes.rateLimited') : t('classes.suggestionError')}</p>;
}

interface CardsProps {
    readonly rows: readonly ContributionRow[];
    readonly currency: string;
    readonly focusClassId: string | null;
    readonly labelId: string;
    readonly onChoose: (classId: string) => void;
}

function ClassCards({ rows, currency, focusClassId, labelId, onChoose }: CardsProps): ReactElement {
    const scale: number = scaleOf(rows);
    return (
        <ul aria-labelledby={labelId} className="flex flex-col gap-2">
            {rows.map((row: ContributionRow): ReactElement => (
                <ClassOptionCard
                    key={row.classId}
                    row={row}
                    scaleBps={scale}
                    currency={currency}
                    focused={row.classId === focusClassId}
                    onChoose={onChoose}
                />
            ))}
        </ul>
    );
}

interface AmountFieldProps extends Pick<ClassStepProps, 'draftMinor' | 'currency' | 'onDraft'> {
    readonly focused: boolean;
}

function AmountField({ draftMinor, currency, onDraft, focused }: AmountFieldProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    return (
        <div data-autofocus={focused ? true : undefined}>
            <MoneyInput label={t('amount.label')} value={draftMinor} currency={currency} hint={t('amount.hint')} onChange={onDraft} />
        </div>
    );
}

export function ClassStep({ overview, suggestion, draftMinor, currency, focusClassId, onDraft, onChoose }: ClassStepProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const labelId: string = useId();
    const rows: readonly ContributionRow[] = contributionRows(overview, draftMinor === null ? undefined : suggestion.data);
    return (
        <div className="flex flex-col gap-4">
            <AmountField draftMinor={draftMinor} currency={currency} onDraft={onDraft} focused={focusClassId === null} />
            <div className="flex flex-col gap-1">
                <div className="flex items-center gap-1.5">
                    <h3 id={labelId} className="text-sm font-semibold text-content">
                        {t('classes.title')}
                    </h3>
                    <InfoHint title={t('classes.infoTitle')} text={t('classes.info')} />
                </div>
                <p className="text-xs text-content-muted">{t('classes.lead')}</p>
                <SuggestionFailure error={draftMinor === null ? null : suggestion.error} />
                <UnknownClasses suggestion={draftMinor === null ? undefined : suggestion.data} />
            </div>
            <ClassCards rows={rows} currency={currency} focusClassId={focusClassId} labelId={labelId} onChoose={onChoose} />
        </div>
    );
}
