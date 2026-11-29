import { useRef, type ReactElement, type RefObject } from 'react';
import { Trans, useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Money } from '@/shared/ui/money';
import { useUpdateNetWorthItem } from '../api/use-net-worth-item.mutations';
import { useDismissedSuggestions, type DismissedSuggestions } from '../lib/dismissed-suggestions';
import { itemName } from '../lib/item-name';
import { cadenceKey } from '../lib/series-cadence';
import { useSubmitAlert, type SubmitAlert } from '../lib/use-submit-alert';
import { NET_WORTH_INPUT_CURRENCY, type NetWorthItem, type NetWorthSuggestedSeries } from '../types';

export interface SeriesSuggestionProps {
    readonly item: NetWorthItem;
}

function Question({ series }: { readonly series: NetWorthSuggestedSeries }): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    return (
        <p className="text-sm text-content">
            <Trans
                i18nKey="suggestion.question"
                ns="netWorth"
                values={{ cadence: t(cadenceKey(series.cadence)), name: series.name }}
                components={{
                    amount: <Money amountMinor={series.typicalAmountMinor} currency={NET_WORTH_INPUT_CURRENCY} />
                }}
            />
        </p>
    );
}

function pending(item: NetWorthItem, dismissed: DismissedSuggestions): NetWorthSuggestedSeries | undefined {
    return item.suggestedSeries.find((series: NetWorthSuggestedSeries): boolean => !dismissed.isDismissed(item.id, series.id));
}

interface AnswersProps {
    readonly item: NetWorthItem;
    readonly series: NetWorthSuggestedSeries;
    readonly onDismiss: () => void;
    readonly onLinked: () => void;
}

function focusRowMenu(anchor: RefObject<HTMLDivElement | null>): void {
    anchor.current?.closest('li')?.querySelector<HTMLElement>('button[aria-haspopup="menu"]')?.focus();
}

function Answers({ item, series, onDismiss, onLinked }: AnswersProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const mutation: ReturnType<typeof useUpdateNetWorthItem> = useUpdateNetWorthItem();
    const { alertMessage, run }: SubmitAlert = useSubmitAlert();
    const names: { readonly series: string; readonly name: string } = { series: series.name, name: itemName(t, item) };
    const link = async (): Promise<void> => {
        if (await run(() => mutation.mutateAsync({ id: item.id, body: { recurringSeriesId: series.id } }), 'toasts.linked')) {
            onLinked();
        }
    };
    return (
        <>
            {alertMessage === null ? null : <Alert title={alertMessage} />}
            <div className="flex flex-wrap gap-2">
                <Button
                    size="sm"
                    loading={mutation.isPending}
                    aria-label={t('suggestion.linkNamed', names)}
                    onClick={(): void => void link()}
                >
                    {t('suggestion.link')}
                </Button>
                <Button
                    size="sm"
                    variant="ghost"
                    disabled={mutation.isPending}
                    aria-label={t('suggestion.dismissNamed', names)}
                    onClick={onDismiss}
                >
                    {t('suggestion.dismiss')}
                </Button>
            </div>
        </>
    );
}

export function SeriesSuggestion({ item }: SeriesSuggestionProps): ReactElement | null {
    const dismissed: DismissedSuggestions = useDismissedSuggestions();
    const anchor: RefObject<HTMLDivElement | null> = useRef<HTMLDivElement>(null);
    const series: NetWorthSuggestedSeries | undefined = pending(item, dismissed);
    if (series === undefined) {
        return null;
    }
    return (
        <div ref={anchor} className="mt-2 flex flex-col gap-2 rounded-control bg-surface-muted p-3">
            <Question series={series} />
            <Answers
                key={series.id}
                item={item}
                series={series}
                onDismiss={(): void => {
                    focusRowMenu(anchor);
                    dismissed.dismiss(item.id, series.id);
                }}
                onLinked={(): void => {
                    focusRowMenu(anchor);
                }}
            />
        </div>
    );
}
