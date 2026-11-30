import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { formatPpBps, formatShareBps, formatTargetBps } from '../../lib/format-bps';
import { useClassLabel, type ClassLabel } from '../../lib/use-class-label';
import { gapSentence, gapStatus } from '../lib/gap-sentence';
import type { ClassRow } from '../lib/overview-view-model';

export interface ClassTargetTableProps {
    readonly rows: readonly ClassRow[];
    readonly currency: string;
}

const CELL: string = 'px-2 py-1.5';

function Row({ row, currency }: { readonly row: ClassRow; readonly currency: string }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioOverview', undefined> = useTranslation('portfolioOverview');
    const locale: SupportedLocale = useLocale();
    const label: ClassLabel = useClassLabel();
    const money = (minor: number): string => formatCurrency(minor, currency, locale);
    return (
        <tr className="border-t border-border">
            <th scope="row" className={`${CELL} text-start font-normal text-content`}>
                {label(row.systemKey, row.name)}
            </th>
            <td className={`${CELL} numeric text-end`}>{money(row.valueMinor)}</td>
            <td className={`${CELL} numeric text-end`}>{formatShareBps(row.shareBps, locale)}</td>
            <td className={`${CELL} numeric text-end`}>{formatTargetBps(row.targetBps, locale)}</td>
            <td className={`${CELL} numeric text-end`}>{formatPpBps(row.deviationBps, locale)}</td>
            <td className={CELL}>{gapSentence(t, gapStatus(row.gapMinor), row.gapMinor, money)}</td>
        </tr>
    );
}

export function ClassTargetTable({ rows, currency }: ClassTargetTableProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioOverview', undefined> = useTranslation('portfolioOverview');
    const headers: readonly string[] = [t('classTable.value'), t('classTable.actual'), t('classTable.target'), t('classTable.deviation')];
    return (
        <div className="sr-only">
            <div>
                <table className="w-full text-xs text-content-muted">
                    <caption>{t('classTable.caption')}</caption>
                    <thead>
                        <tr className="text-content">
                            <th scope="col" className={`${CELL} text-start font-medium`}>
                                {t('classTable.class')}
                            </th>
                            {headers.map((header: string): ReactElement => (
                                <th key={header} scope="col" className={`${CELL} text-end font-medium`}>
                                    {header}
                                </th>
                            ))}
                            <th scope="col" className={`${CELL} text-start font-medium`}>
                                {t('classTable.gap')}
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row: ClassRow): ReactElement => (
                            <Row key={row.classId} row={row} currency={currency} />
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
