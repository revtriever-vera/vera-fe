import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useClassLabel, type ClassLabel } from '../../lib/use-class-label';
import type { ClassSeries } from './evolution-series';

export function useSeriesNames(series: readonly ClassSeries[]): ReadonlyMap<string, string> {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const label: ClassLabel = useClassLabel();
    return new Map<string, string>(
        series.map((item: ClassSeries): [string, string] => [
            item.key,
            item.classId === null ? t('unclassified') : label(item.systemKey, item.name)
        ])
    );
}

export function seriesColor(item: Pick<ClassSeries, 'colorKey'>): string {
    return item.colorKey === null ? 'var(--color-chart-unclassified)' : `var(--color-class-${item.colorKey.slice(1)})`;
}
