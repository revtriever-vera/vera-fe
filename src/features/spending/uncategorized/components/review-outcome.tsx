import { useEffect, useRef, type ReactElement, type RefObject } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import type { ReviewOutcome } from '../lib/use-group-review';

export interface ReviewOutcomeNoteProps {
    readonly outcome: ReviewOutcome | null;
    readonly pending: boolean;
    readonly onUndo: () => void;
}

function OutcomeText({ outcome, pending }: { readonly outcome: ReviewOutcome | null; readonly pending: boolean }): ReactElement | null {
    const { t }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    if (pending) {
        return <span>{t('uncategorized.review.applying')}</span>;
    }
    if (outcome === null) {
        return null;
    }
    if (outcome.undone) {
        return <span>{t('uncategorized.review.undone', { label: outcome.label })}</span>;
    }
    return <span>{t('uncategorized.review.applied', { label: outcome.label, count: outcome.count })}</span>;
}

export function ReviewOutcomeNote({ outcome, pending, onUndo }: ReviewOutcomeNoteProps): ReactElement {
    const { t }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const canUndo: boolean = outcome !== null && outcome.ruleId !== null;
    const note: RefObject<HTMLOutputElement | null> = useRef<HTMLOutputElement>(null);
    const undone: boolean = outcome?.undone === true;
    useEffect((): void => {
        if (undone) {
            note.current?.focus();
        }
    }, [undone]);
    return (
        <div className="flex min-h-8 flex-wrap items-center gap-x-3 gap-y-1 text-sm text-content">
            <output ref={note} tabIndex={-1} className="outline-none">
                <OutcomeText outcome={outcome} pending={pending} />
            </output>
            {canUndo ? (
                <Button variant="ghost" size="sm" disabled={pending} onClick={onUndo}>
                    {t('uncategorized.review.undo')}
                </Button>
            ) : null}
        </div>
    );
}
