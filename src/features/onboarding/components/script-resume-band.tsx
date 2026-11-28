import type { ReactElement } from 'react';
import { ArrowRight } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { useResumeCard, type ResumeCard } from '../lib/use-resume-card';

export function ScriptResumeBand(): ReactElement | null {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const card: ResumeCard = useResumeCard();
    if (card.conversation === null) {
        return null;
    }
    return (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-border bg-accent-tint px-4 py-2.5">
            <span className="text-xs text-content-muted">{t('bandPaused', { count: card.conversation.remainingSteps })}</span>
            <Button size="sm" loading={card.busy} onClick={card.resume}>
                {t('resume')}
                <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
        </div>
    );
}
