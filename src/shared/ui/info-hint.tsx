import { useId, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Info } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { RichBalloon } from './tooltip';

export interface InfoHintProps {
    readonly title: string;
    readonly text: string;
    readonly className?: string;
}

export function InfoHint({ title, text, className }: InfoHintProps): ReactElement {
    const { t }: UseTranslationResponse<'common', undefined> = useTranslation();
    const descriptionId: string = useId();
    return (
        <>
            <RichBalloon content={text}>
                <button
                    type="button"
                    aria-label={t('infoHintLabel', { title })}
                    aria-describedby={descriptionId}
                    className={cn(
                        'relative inline-flex size-4 shrink-0 cursor-help items-center justify-center rounded-full text-content-subtle transition-colors before:absolute before:-inset-1 before:content-[""] hover:text-content-muted focus-visible:text-content focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                        className
                    )}
                >
                    <Info className="size-3.5" aria-hidden="true" strokeWidth={2.25} />
                </button>
            </RichBalloon>
            <span id={descriptionId} className="sr-only">
                {text}
            </span>
        </>
    );
}
