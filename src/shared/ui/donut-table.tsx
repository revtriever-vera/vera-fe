import type { ReactElement } from 'react';
import type { CompositionGroup, CompositionSlice } from '@/shared/lib/composition/composition.types';
import { formatShare, shareOf } from '@/shared/lib/composition/donut-arcs';
import { formatCurrency } from '@/shared/lib/format/currency';
import type { SupportedLocale } from '@/shared/lib/locale';
import { useUiLocale } from './ui-text';

export interface DonutTableText {
    readonly legendLabel: string;
    readonly tableCaption: string;
    readonly nameHeader: string;
    readonly valueHeader: string;
    readonly shareHeader: string;
}

export interface DonutTableProps {
    readonly groups: readonly CompositionGroup[];
    readonly total: number;
    readonly currency: string;
    readonly text: DonutTableText;
}

const CELL: string = 'px-2 py-1.5';

interface GroupRowsProps {
    readonly group: CompositionGroup;
    readonly total: number;
    readonly currency: string;
    readonly locale: SupportedLocale;
}

function GroupRows({ group, total, currency, locale }: GroupRowsProps): ReactElement {
    return (
        <tbody>
            <tr>
                <th scope="rowgroup" colSpan={3} className={`${CELL} text-start font-semibold text-content`}>
                    {group.label}
                </th>
            </tr>
            {group.slices.map((slice: CompositionSlice): ReactElement => (
                <tr key={slice.key} className="border-t border-border">
                    <th scope="row" className={`${CELL} text-start font-normal`}>
                        {slice.label}
                    </th>
                    <td className={`${CELL} numeric text-end`}>{formatCurrency(slice.valueMinor, currency, locale)}</td>
                    <td className={`${CELL} numeric text-end`}>{formatShare(shareOf(slice.valueMinor, total), locale)}</td>
                </tr>
            ))}
        </tbody>
    );
}

export function DonutTable({ groups, total, currency, text }: DonutTableProps): ReactElement {
    const locale: SupportedLocale = useUiLocale();
    return (
        <div className="sr-only">
            <div>
                <table className="w-full text-xs text-content-muted">
                    <caption>{text.tableCaption}</caption>
                    <thead>
                        <tr className="text-content">
                            <th scope="col" className={`${CELL} text-start font-medium`}>
                                {text.nameHeader}
                            </th>
                            <th scope="col" className={`${CELL} text-end font-medium`}>
                                {text.valueHeader}
                            </th>
                            <th scope="col" className={`${CELL} text-end font-medium`}>
                                {text.shareHeader}
                            </th>
                        </tr>
                    </thead>
                    {groups.map((group: CompositionGroup): ReactElement => (
                        <GroupRows key={group.key} group={group} total={total} currency={currency} locale={locale} />
                    ))}
                </table>
            </div>
        </div>
    );
}
