import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { screenOf, suggestionKeys, type SuggestionKey } from '../lib/assistant-screens';

export interface AssistantSuggestionsProps {
    readonly path: string;
    readonly layout?: 'panel' | 'page';
    readonly disabled: boolean;
    readonly onPick: (text: string) => void;
}

function SuggestionsIntro({ page }: { readonly page: boolean }): ReactElement {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    if (page) {
        return (
            <div className="flex flex-col items-center gap-2 text-center">
                <h2 className="m-0 text-2xl font-extrabold text-content">{t('copilot.greeting')}</h2>
                <p className="m-0 max-w-md text-sm text-content-muted">{t('copilot.hint')}</p>
            </div>
        );
    }
    return (
        <div className="flex flex-col gap-1">
            <h3 className="m-0 text-base font-semibold text-content">{t('empty.title')}</h3>
            <p className="m-0 text-sm text-content-muted">{t('empty.hint')}</p>
        </div>
    );
}

export function AssistantSuggestions({ path, layout = 'panel', disabled, onPick }: AssistantSuggestionsProps): ReactElement {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    const page: boolean = layout === 'page';
    return (
        <div className={cn('flex flex-col p-1', page ? 'gap-6' : 'gap-3')}>
            <SuggestionsIntro page={page} />
            <ul className={cn('m-0 grid list-none gap-2 p-0', page && 'sm:grid-cols-2 sm:gap-3')}>
                {suggestionKeys(screenOf(path)).map((key: SuggestionKey): ReactElement => {
                    const text: string = t(key);
                    return (
                        <li key={key} className="flex">
                            <button
                                type="button"
                                disabled={disabled}
                                onClick={(): void => {
                                    onPick(text);
                                }}
                                className={cn(
                                    'w-full rounded-control border border-border bg-surface px-3 py-2 text-start text-sm text-content transition-colors hover:bg-surface-muted disabled:opacity-50',
                                    page && 'min-h-14 px-4 py-3'
                                )}
                            >
                                {text}
                            </button>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
