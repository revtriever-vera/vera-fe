import { useId, type ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Button } from '@/shared/ui/button';
import { SelectMenu, type SelectChoice } from '@/shared/ui/select-menu';
import { Skeleton } from '@/shared/ui/skeleton';
import { useLinkableSeries } from '../api/use-linkable-series.query';
import { seriesLabel } from '../lib/series-cadence';
import { NO_SERIES, type LinkableSeries } from '../types';

export interface SeriesSelectFieldProps {
    readonly value: string;
    readonly onChange: (value: string) => void;
}

function useChoices(series: readonly LinkableSeries[]): readonly SelectChoice[] {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const locale: SupportedLocale = useLocale();
    return [
        { value: NO_SERIES, label: t('form.seriesNone'), warning: null },
        ...series.map((entry: LinkableSeries): SelectChoice => ({ value: entry.id, label: seriesLabel(t, entry, locale), warning: null }))
    ];
}

function SeriesMenu({ series, value, onChange }: SeriesSelectFieldProps & { readonly series: readonly LinkableSeries[] }): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const labelId: string = useId();
    const hintId: string = useId();
    const choices: readonly SelectChoice[] = useChoices(series);
    return (
        <div className="flex flex-col gap-1.5">
            <span id={labelId} className="text-sm font-medium text-content">
                {t('form.series')}
            </span>
            <SelectMenu
                value={value}
                choices={choices}
                placeholder={t('form.seriesNone')}
                ariaLabelledBy={labelId}
                ariaDescribedBy={hintId}
                onChange={onChange}
            />
            <p id={hintId} className="text-2xs text-content-muted">
                {t('form.seriesHint')}
            </p>
        </div>
    );
}

export function SeriesSelectField({ value, onChange }: SeriesSelectFieldProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const series: UseQueryResult<readonly LinkableSeries[]> = useLinkableSeries();
    if (series.data !== undefined) {
        return <SeriesMenu series={series.data} value={value} onChange={onChange} />;
    }
    if (series.error !== null) {
        return (
            <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm text-content-muted">{t('form.seriesLoadError')}</p>
                <Button variant="secondary" size="sm" loading={series.isFetching} onClick={(): void => void series.refetch()}>
                    {t('retry')}
                </Button>
            </div>
        );
    }
    return <Skeleton className="h-10 w-full" />;
}
