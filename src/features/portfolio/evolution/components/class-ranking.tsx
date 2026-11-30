import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { seriesKey, type ClassSeries } from '../lib/evolution-series';
import { rankingGroups, type RankingGroups } from '../lib/evolution-view-model';
import type { EvolutionFormat } from '../lib/use-evolution-format';
import { seriesColor, useSeriesNames } from '../lib/use-series-names';
import type { EvolutionRankingRow } from '../types';
import { EstimatedBadge } from './estimated-badge';
import { EvolutionCard } from './evolution-card';

export interface ClassRankingProps {
    readonly ranking: readonly EvolutionRankingRow[];
    readonly series: readonly ClassSeries[];
    readonly estimated: boolean;
    readonly format: EvolutionFormat;
}

interface GroupProps {
    readonly title: string;
    readonly rows: readonly EvolutionRankingRow[];
    readonly series: readonly ClassSeries[];
    readonly format: EvolutionFormat;
}

function signedMoney(format: EvolutionFormat, amountMinor: number): string {
    const text: string = format.money(Math.abs(amountMinor));
    if (amountMinor > 0) {
        return `+${text}`;
    }
    return amountMinor < 0 ? `−${text}` : text;
}

function ShareChange({ row, format }: { readonly row: EvolutionRankingRow; readonly format: EvolutionFormat }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const values: { start: string; end: string } = { start: format.share(row.startShareBps), end: format.share(row.endShareBps) };
    return (
        <span className="numeric text-xs text-content-muted">
            <span aria-hidden="true">{t('ranking.share', values)}</span>
            <span className="sr-only">{t('ranking.shareSpoken', values)}</span>
        </span>
    );
}

function Group({ title, rows, series, format }: GroupProps): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const names: ReadonlyMap<string, string> = useSeriesNames(series);
    const byKey: ReadonlyMap<string, ClassSeries> = new Map<string, ClassSeries>(
        series.map((item: ClassSeries): [string, ClassSeries] => [item.key, item])
    );
    if (rows.length === 0) {
        return null;
    }
    return (
        <div className="flex min-w-0 flex-col gap-2">
            <h4 className="text-sm font-semibold text-content-muted">{title}</h4>
            <ol className="flex flex-col gap-2">
                {rows.map((row: EvolutionRankingRow): ReactElement => {
                    const key: string = seriesKey(row.classId);
                    return (
                        <li key={key} className="flex items-start gap-2 text-sm">
                            <span
                                aria-hidden="true"
                                className="mt-1.5 size-2.5 shrink-0 rounded-sm"
                                style={{ backgroundColor: seriesColor(byKey.get(key) ?? { colorKey: null }) }}
                            />
                            <span className="min-w-0 flex-1">{names.get(key) ?? t('unclassified')}</span>
                            <span className="flex flex-col items-end">
                                <span className="numeric font-semibold">{signedMoney(format, row.variationMinor)}</span>
                                <ShareChange row={row} format={format} />
                            </span>
                        </li>
                    );
                })}
            </ol>
        </div>
    );
}

export function ClassRanking({ ranking, series, estimated, format }: ClassRankingProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const groups: RankingGroups = rankingGroups(ranking);
    return (
        <EvolutionCard title={t('ranking.title')} info={t('ranking.info')} aside={estimated ? <EstimatedBadge /> : null}>
            {groups.top.length === 0 ? (
                <p className="text-sm text-content-muted">{t('ranking.empty')}</p>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                    <Group
                        title={groups.topGrew ? t('ranking.top') : t('ranking.topVariation')}
                        rows={groups.top}
                        series={series}
                        format={format}
                    />
                    <Group
                        title={groups.topGrew ? t('ranking.bottom') : t('ranking.bottomVariation')}
                        rows={groups.bottom}
                        series={series}
                        format={format}
                    />
                </div>
            )}
        </EvolutionCard>
    );
}
