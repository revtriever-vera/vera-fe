import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Badge } from '@/shared/ui/badge';
import type { EvolutionRow } from '../lib/net-worth-evolution';
import type { HistoryFormat } from '../lib/use-history-format';

export interface EvolutionReadoutProps {
    readonly row: EvolutionRow;
    readonly format: HistoryFormat;
}

export function NetValue({ row, format }: EvolutionReadoutProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    if (row.netMinor === null) {
        return <span className="text-content-muted">{t('evolution.gap')}</span>;
    }
    return (
        <span className="inline-flex flex-wrap items-center justify-end gap-1.5">
            <span className="numeric">{format.money(row.netMinor)}</span>
            {row.estimated ? <Badge tone="neutral">{t('evolution.estimated')}</Badge> : null}
        </span>
    );
}

export function ChangeList({ labels }: { readonly labels: readonly string[] }): ReactElement | null {
    if (labels.length === 0) {
        return null;
    }
    return (
        <ul className="flex flex-col text-xs text-content-muted">
            {labels.map((label: string): ReactElement => (
                <li key={label}>{label}</li>
            ))}
        </ul>
    );
}

export function EvolutionReadout({ row, format }: EvolutionReadoutProps): ReactElement {
    return (
        <div className="flex flex-col gap-1 rounded-control border border-border bg-surface px-3 py-2">
            <p className="text-xs text-content-muted">{format.rowLabel(row)}</p>
            <p className="text-sm font-semibold text-content">
                <NetValue row={row} format={format} />
            </p>
            <ChangeList labels={format.changes(row)} />
        </div>
    );
}
