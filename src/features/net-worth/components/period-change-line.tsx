import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { PeriodChange } from '../lib/net-worth-evolution';
import type { HistoryFormat } from '../lib/use-history-format';

export interface PeriodChangeLineProps {
    readonly change: PeriodChange;
    readonly format: HistoryFormat;
}

type ChangeKey = 'up' | 'down' | 'flat';

function directionOf(deltaMinor: number): ChangeKey {
    if (deltaMinor > 0) {
        return 'up';
    }
    return deltaMinor < 0 ? 'down' : 'flat';
}

export function PeriodChangeLine({ change, format }: PeriodChangeLineProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const direction: ChangeKey = directionOf(change.deltaMinor);
    const values: { readonly delta: string; readonly from: string; readonly added: string } = {
        delta: format.money(Math.abs(change.deltaMinor)),
        from: format.month(change.fromMonth),
        added: format.money(change.addedMinor)
    };
    const text: string = change.hasAdded ? t(`evolution.change.${direction}Added`, values) : t(`evolution.change.${direction}`, values);
    return <p className="text-sm text-content-muted">{text}</p>;
}
