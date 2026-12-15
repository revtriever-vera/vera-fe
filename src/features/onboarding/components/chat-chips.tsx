import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import type { ConversationAction, ConversationChip } from '../types';

export interface ChatChipsProps {
    readonly chips: readonly ConversationChip[];
    readonly enabled: boolean;
    readonly onAction: (action: ConversationAction) => void;
}

export function ChatChips({ chips, enabled, onAction }: ChatChipsProps): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    return (
        <fieldset className="relative m-0 min-w-0 border-0 p-0">
            <legend className="sr-only">{t('chipsLabel')}</legend>
            <div className="flex flex-wrap gap-2">
                {chips.map((chip: ConversationChip): ReactElement => (
                    <button
                        key={chip.id}
                        type="button"
                        disabled={!enabled}
                        onClick={(): void => {
                            onAction(chip.action);
                        }}
                        className={cn(
                            'min-h-10 rounded-full max-sm:min-h-11 border bg-surface px-4 text-sm font-bold transition-colors enabled:hover:bg-accent-soft disabled:cursor-default disabled:opacity-45',
                            chip.quiet === true ? 'border-border text-content-muted' : 'border-accent text-accent-strong'
                        )}
                    >
                        {chip.label}
                    </button>
                ))}
            </div>
        </fieldset>
    );
}
