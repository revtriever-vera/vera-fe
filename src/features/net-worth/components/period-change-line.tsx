import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Badge } from '@/shared/ui/badge';
import type { PeriodChange } from '../lib/net-worth-evolution';
import type { HistoryFormat } from '../lib/use-history-format';

export interface PeriodChangeLineProps {
    readonly change: PeriodChange;
    readonly format: HistoryFormat;
}

type ChangeKey = 'up' | 'down' | 'flat';

type ChangeValues = Readonly<Record<'delta' | 'from' | 'added', string>>;

function directionOf(deltaMinor: number): ChangeKey {
    if (deltaMinor > 0) {
        return 'up';
    }
    return deltaMinor < 0 ? 'down' : 'flat';
}

function useSentences(change: PeriodChange, format: HistoryFormat): readonly string[] {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const direction: ChangeKey = directionOf(change.deltaMinor);
    const values: ChangeValues = {
        delta: format.money(Math.abs(change.deltaMinor)),
        from: format.month(change.fromMonth),
        added: format.money(Math.abs(change.addedMinor))
    };
    if (!change.hasAdded) {
        return [t(`evolution.change.${direction}`, values)];
    }
    if (change.addedMinor < 0) {
        return [t(`evolution.change.${direction}`, values), t('evolution.change.addedNegative', values)];
    }
    return [t(`evolution.change.${direction}Added`, values)];
}

export function PeriodChangeLine({ change, format }: PeriodChangeLineProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const sentences: readonly string[] = useSentences(change, format);
    return (
        <p className="flex flex-wrap items-center gap-x-1 gap-y-1 text-sm text-content-muted">
            {sentences.map((sentence: string): ReactElement => (
                <span key={sentence}>{sentence}</span>
            ))}
            {change.estimated ? <Badge tone="neutral">{t('evolution.estimated')}</Badge> : null}
        </p>
    );
}
