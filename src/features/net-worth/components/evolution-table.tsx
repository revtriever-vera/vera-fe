import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Badge } from '@/shared/ui/badge';
import { ResponsiveRows } from '@/shared/ui/responsive-rows';
import type { TableColumn } from '@/shared/ui/table';
import type { EvolutionRow } from '../lib/net-worth-evolution';
import type { HistoryFormat } from '../lib/use-history-format';
import { ChangeList, NetValue } from './evolution-readout';

export interface EvolutionTableProps {
    readonly rows: readonly EvolutionRow[];
    readonly format: HistoryFormat;
}

interface AmountProps {
    readonly amountMinor: number | null;
    readonly format: HistoryFormat;
    readonly estimated?: boolean;
}

function Amount({ amountMinor, format, estimated = false }: AmountProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    if (amountMinor === null) {
        return <span className="text-content-muted">{t('evolution.gap')}</span>;
    }
    return (
        <span className="inline-flex flex-wrap items-center justify-end gap-1.5">
            <span className="numeric">{format.money(amountMinor)}</span>
            {estimated ? <Badge tone="neutral">{t('evolution.estimated')}</Badge> : null}
        </span>
    );
}

function useColumns(format: HistoryFormat): readonly TableColumn<EvolutionRow>[] {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    return [
        {
            key: 'month',
            header: t('evolution.table.month'),
            render: (row: EvolutionRow): ReactElement => (
                <div className="flex flex-col gap-0.5">
                    <span className="font-medium">{format.rowLabel(row)}</span>
                    <ChangeList labels={format.changes(row)} />
                </div>
            )
        },
        {
            key: 'have',
            header: t('evolution.table.have'),
            align: 'right',
            render: (row: EvolutionRow): ReactElement => <Amount amountMinor={row.haveMinor} format={format} estimated={row.estimated} />
        },
        {
            key: 'owe',
            header: t('evolution.table.owe'),
            align: 'right',
            render: (row: EvolutionRow): ReactElement => <Amount amountMinor={row.oweMinor} format={format} />
        },
        {
            key: 'net',
            header: t('evolution.table.net'),
            align: 'right',
            render: (row: EvolutionRow): ReactElement => (
                <span className="font-semibold">
                    <NetValue row={row} format={format} />
                </span>
            )
        }
    ];
}

export function EvolutionTable({ rows, format }: EvolutionTableProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const columns: readonly TableColumn<EvolutionRow>[] = useColumns(format);
    return (
        <ResponsiveRows
            label={t('evolution.table.label')}
            columns={columns}
            rows={[...rows].reverse()}
            rowKey={(row: EvolutionRow): string => row.key}
        />
    );
}
