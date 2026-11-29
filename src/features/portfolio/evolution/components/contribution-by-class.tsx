import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { seriesKey, type ClassSeries } from '../lib/evolution-series';
import { contributionRows } from '../lib/evolution-view-model';
import type { EvolutionFormat } from '../lib/use-evolution-format';
import { seriesColor, useSeriesNames } from '../lib/use-series-names';
import type { ClassContribution } from '../types';

export interface ContributionByClassProps {
    readonly rows: readonly ClassContribution[];
    readonly series: readonly ClassSeries[];
    readonly format: EvolutionFormat;
}

interface RowProps {
    readonly row: ClassContribution;
    readonly name: string;
    readonly color: string;
    readonly widthPct: number;
    readonly format: EvolutionFormat;
}

function Row({ row, name, color, widthPct, format }: RowProps): ReactElement {
    return (
        <li className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 text-content-muted">{name}</span>
                <span className="numeric font-semibold text-content">{format.money(row.contributionMinor)}</span>
            </div>
            <span aria-hidden="true" className="h-1.5 w-full rounded-full bg-surface-muted">
                <span className="block h-full rounded-full" style={{ width: `${String(widthPct)}%`, backgroundColor: color }} />
            </span>
        </li>
    );
}

export function ContributionByClass({ rows, series, format }: ContributionByClassProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const names: ReadonlyMap<string, string> = useSeriesNames(series);
    const byKey: ReadonlyMap<string, ClassSeries> = new Map<string, ClassSeries>(
        series.map((item: ClassSeries): [string, ClassSeries] => [item.key, item])
    );
    const visible: readonly ClassContribution[] = contributionRows(rows);
    const max: number = Math.max(1, ...visible.map((row: ClassContribution): number => Math.abs(row.contributionMinor)));
    return (
        <div className="flex flex-col gap-2 border-t border-border pt-3">
            <h4 className="text-sm font-semibold">{t('flows.whereTitle')}</h4>
            {visible.length === 0 ? (
                <p className="text-sm text-content-muted">{t('flows.whereEmpty')}</p>
            ) : (
                <ul className="flex flex-col gap-2.5">
                    {visible.map((row: ClassContribution): ReactElement => {
                        const key: string = seriesKey(row.classId);
                        return (
                            <Row
                                key={key}
                                row={row}
                                name={names.get(key) ?? t('unclassified')}
                                color={seriesColor(byKey.get(key) ?? { colorKey: null })}
                                widthPct={(Math.abs(row.contributionMinor) / max) * 100}
                                format={format}
                            />
                        );
                    })}
                </ul>
            )}
        </div>
    );
}
