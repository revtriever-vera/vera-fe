import { useId, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { screenOf, suggestionKeys, type SuggestionKey } from '../lib/assistant-screens';
import { lastAnswerDone, unaskedSuggestions } from '../lib/follow-ups';
import type { MessageView } from '../types';

export interface AssistantFollowUpsProps {
    readonly path: string;
    readonly messages: readonly MessageView[];
    readonly disabled: boolean;
    readonly onPick: (text: string) => void;
}

export function AssistantFollowUps({ path, messages, disabled, onPick }: AssistantFollowUpsProps): ReactElement | null {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    const titleId: string = useId();
    const texts: readonly string[] = suggestionKeys(screenOf(path)).map((key: SuggestionKey): string => t(key));
    const left: readonly string[] = unaskedSuggestions(texts, messages);
    if (disabled || left.length === 0 || !lastAnswerDone(messages)) {
        return null;
    }
    return (
        <div className="flex flex-col gap-2">
            <p id={titleId} className="m-0 text-xs font-semibold text-content-subtle">
                {t('followUps.title')}
            </p>
            <ul aria-labelledby={titleId} className="m-0 flex list-none flex-wrap gap-2 p-0">
                {left.map((text: string): ReactElement => (
                    <li key={text} className="flex max-w-full">
                        <button
                            type="button"
                            onClick={(): void => {
                                onPick(text);
                            }}
                            className="min-h-11 rounded-control sm:min-h-9 border border-border bg-surface px-3 py-1.5 text-start text-sm text-content transition-colors hover:bg-surface-muted"
                        >
                            {text}
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    );
}
