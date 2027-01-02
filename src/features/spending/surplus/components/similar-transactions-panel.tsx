import { useId, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Money } from '@/shared/ui/money';
import { formatIsoDayMonth } from '@/shared/lib/format/date';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import type { SimilarTransaction } from '../../types';

export interface SimilarTransactionsPanelProps {
    readonly items: readonly SimilarTransaction[];
    readonly currency: string;
    readonly busy: boolean;
    readonly onKeep: () => void;
    readonly onUndo: () => void;
    readonly onInspect: () => void;
}

function SimilarItemRow({
    item,
    currency,
    locale
}: {
    readonly item: SimilarTransaction;
    readonly currency: string;
    readonly locale: SupportedLocale;
}): ReactElement {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    return (
        <li className="flex flex-col gap-0.5 border-t border-caution/20 py-2 first:border-t-0 first:pt-0">
            <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="min-w-0 break-words font-semibold text-content">
                    {formatIsoDayMonth(item.date, locale)} · {item.description}
                </span>
                <Money amountMinor={item.amountMinor} currency={currency} className="shrink-0 font-bold text-content" />
            </div>
            <p className="text-xs text-content-muted">
                {t('spending.similar.existing', {
                    date: formatIsoDayMonth(item.existingDate, locale),
                    description: item.existingDescription
                })}
            </p>
        </li>
    );
}

function SimilarActions(props: {
    readonly busy: boolean;
    readonly onKeep: () => void;
    readonly onUndo: () => void;
    readonly onInspect: () => void;
}): ReactElement {
    const { busy, onKeep, onUndo, onInspect } = props;
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    return (
        <div className="flex flex-wrap gap-2">
            <Button variant="secondary" disabled={busy} onClick={onKeep} className="min-h-11">
                {t('spending.similar.keep')}
            </Button>
            <Button variant="secondary" loading={busy} onClick={onUndo} className="min-h-11">
                {t('spending.similar.undo')}
            </Button>
            <Button variant="ghost" disabled={busy} onClick={onInspect} className="min-h-11 shadow-none!">
                {t('spending.similar.inspect')}
            </Button>
        </div>
    );
}

export function SimilarTransactionsPanel(props: SimilarTransactionsPanelProps): ReactElement {
    const { items, currency, busy, onKeep, onUndo, onInspect } = props;
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    const locale: SupportedLocale = useLocale();
    const titleId: string = useId();
    return (
        <section aria-labelledby={titleId} className="flex flex-col gap-3 rounded-md border border-caution/30 bg-caution-soft p-3.5">
            <div className="flex flex-col gap-1">
                <h3 id={titleId} className="text-sm font-extrabold text-caution">
                    {t('spending.similar.title', { count: items.length })}
                </h3>
                <p className="text-sm text-content">{t('spending.similar.body')}</p>
            </div>
            <ul className="flex flex-col">
                {items.map((item: SimilarTransaction): ReactElement => (
                    <SimilarItemRow key={item.transactionId} item={item} currency={currency} locale={locale} />
                ))}
            </ul>
            <SimilarActions busy={busy} onKeep={onKeep} onUndo={onUndo} onInspect={onInspect} />
        </section>
    );
}
