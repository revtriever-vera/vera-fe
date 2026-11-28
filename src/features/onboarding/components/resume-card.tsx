import type { ReactElement } from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { useResumeCard, type ResumeCard as ResumeCardState } from '../lib/use-resume-card';
import type { ConversationPending } from '../types';

function PendingLine({ pending }: { readonly pending: readonly ConversationPending[] }): ReactElement | null {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    if (pending.length === 0) {
        return null;
    }
    return (
        <p className="m-0 text-xs text-content-muted">
            {t('resumeCardPending', { items: pending.map((item: ConversationPending): string => item.label).join(' · ') })}
        </p>
    );
}

export function ResumeCard(): ReactElement | null {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const card: ResumeCardState = useResumeCard();
    if (card.conversation === null) {
        return null;
    }
    return (
        <section
            aria-label={t('resumeCardTitle')}
            className="mx-page-x mt-page-y flex flex-wrap items-center justify-between gap-3 rounded-card border border-accent/30 bg-accent-tint p-3 sm:p-4"
        >
            <div className="flex min-w-0 items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-control bg-accent text-accent-contrast">
                    <MessageCircle className="size-4" aria-hidden="true" />
                </span>
                <div className="flex min-w-0 flex-col gap-0.5">
                    <h2 className="m-0 text-sm font-bold text-content">
                        {t('resumeCardHeading', { count: card.conversation.remainingSteps })}
                    </h2>
                    <PendingLine pending={card.conversation.pending} />
                </div>
            </div>
            <Button loading={card.busy} onClick={card.resume}>
                {t('resumeCardAction')}
                <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
        </section>
    );
}
