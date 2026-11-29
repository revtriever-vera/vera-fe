import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { valuesByClass, type ClassSeries } from '../lib/evolution-series';
import type { EvolutionFormat } from '../lib/use-evolution-format';
import type { ClassValue, EvolutionPoint } from '../types';

interface TableProps {
    readonly points: readonly EvolutionPoint[];
    readonly format: EvolutionFormat;
}

export function NetWorthTable({ points, format }: TableProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    return (
        <div className="sr-only">
            <table>
                <caption>{t('table.netWorth')}</caption>
                <thead>
                    <tr>
                        <th scope="col">{t('table.date')}</th>
                        <th scope="col">{t('table.value')}</th>
                        <th scope="col">{t('table.estimated')}</th>
                    </tr>
                </thead>
                <tbody>
                    {points.map((point: EvolutionPoint): ReactElement => (
                        <tr key={`${point.kind}-${point.date}`}>
                            <th scope="row">{format.pointLabel(point)}</th>
                            <td>{format.money(point.totalMinor)}</td>
                            <td>{format.share(point.quality.estimatedShareBps)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export interface ClassTableProps extends TableProps {
    readonly series: readonly ClassSeries[];
    readonly names: ReadonlyMap<string, string>;
}

function ClassRow({
    point,
    series,
    format
}: {
    readonly point: EvolutionPoint;
    readonly series: readonly ClassSeries[];
    readonly format: EvolutionFormat;
}): ReactElement {
    const values: ReadonlyMap<string, ClassValue> = valuesByClass(point);
    return (
        <tr>
            <th scope="row">{format.pointLabel(point)}</th>
            {series.map((item: ClassSeries): ReactElement => (
                <td key={item.key}>{format.money(values.get(item.key)?.valueMinor ?? 0)}</td>
            ))}
        </tr>
    );
}

export function ClassValuesTable({ points, format, series, names }: ClassTableProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    return (
        <div className="sr-only">
            <table>
                <caption>{t('table.byClass')}</caption>
                <thead>
                    <tr>
                        <th scope="col">{t('table.date')}</th>
                        {series.map((item: ClassSeries): ReactElement => (
                            <th key={item.key} scope="col">
                                {names.get(item.key)}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {points.map((point: EvolutionPoint): ReactElement => (
                        <ClassRow key={`${point.kind}-${point.date}`} point={point} series={series} format={format} />
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export function FlowsTable({ points, format }: TableProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    return (
        <div className="sr-only">
            <table>
                <caption>{t('table.flows')}</caption>
                <thead>
                    <tr>
                        <th scope="col">{t('table.date')}</th>
                        <th scope="col">{t('flows.contribution')}</th>
                        <th scope="col">{t('flows.appreciation')}</th>
                    </tr>
                </thead>
                <tbody>
                    {points.map((point: EvolutionPoint): ReactElement => (
                        <tr key={`${point.kind}-${point.date}`}>
                            <th scope="row">{format.pointLabel(point)}</th>
                            <td>{format.money(point.contributionMinor)}</td>
                            <td>{format.money(point.appreciationMinor)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
