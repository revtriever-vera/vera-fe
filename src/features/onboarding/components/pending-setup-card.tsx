import type { ReactElement } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowRight, ListChecks, X } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { pendingLinkOf } from '../lib/pending-path';
import { usePendingSetup, type PendingSetup } from '../lib/use-pending-setup';
import type { ConversationPending, PendingLink } from '../types';

function PendingRow({ item }: { readonly item: ConversationPending }): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const link: PendingLink = pendingLinkOf(item.key);
    return (
        <li className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-accent/20 py-2 first:border-t-0">
            <span className="text-sm text-content">{item.label}</span>
            <Link
                to={link.to}
                search={link.search}
                aria-label={t('pendingCardResolveLabel', { item: item.label })}
                className="inline-flex min-h-8 items-center gap-1 text-sm font-semibold text-accent-strong underline-offset-2 hover:underline"
            >
                {t('pendingCardResolve')}
                <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
        </li>
    );
}

export function PendingSetupCard(): ReactElement | null {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const card: PendingSetup | null = usePendingSetup();
    if (card === null) {
        return null;
    }
    return (
        <section
            aria-label={t('pendingCardTitle')}
            className="mx-page-x mt-page-y flex flex-col gap-2 rounded-card border border-accent/30 bg-accent-tint p-3 sm:p-4"
        >
            <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-control bg-accent text-accent-contrast">
                        <ListChecks className="size-4" aria-hidden="true" />
                    </span>
                    <div className="flex min-w-0 flex-col gap-0.5">
                        <h2 className="m-0 text-sm font-bold text-content">{t('pendingCardHeading', { count: card.pending.length })}</h2>
                        <p className="m-0 text-xs text-content-muted">{t('pendingCardHint')}</p>
                    </div>
                </div>
                <button
                    type="button"
                    aria-label={t('pendingCardDismiss')}
                    title={t('pendingCardDismiss')}
                    onClick={card.dismiss}
                    className="inline-flex size-8 shrink-0 items-center justify-center rounded-control text-content-muted transition-colors hover:bg-surface hover:text-content"
                >
                    <X className="size-4" aria-hidden="true" />
                </button>
            </div>
            <ul className="m-0 flex list-none flex-col p-0 sm:pl-12">
                {card.pending.map((item: ConversationPending): ReactElement => (
                    <PendingRow key={item.key} item={item} />
                ))}
            </ul>
        </section>
    );
}
