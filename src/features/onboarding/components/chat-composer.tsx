import { Paperclip, SendHorizontal } from 'lucide-react';
import { useId, useState, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import { Button } from '@/shared/ui/button';
import type { ConversationAction } from '../types';

export const MAX_TEXT_LENGTH: number = 1000;

export interface ChatComposerProps {
    readonly busy: boolean;
    readonly onAction: (action: ConversationAction) => void;
    readonly onAttach?: () => void;
}

function AttachButton({ onAttach }: { readonly onAttach?: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const toast: ToastApi = useToast();
    return (
        <Button
            variant="secondary"
            className="size-11 shrink-0 rounded-full p-0"
            aria-label={t('attach')}
            onClick={(): void => {
                if (onAttach === undefined) {
                    toast.show({ tone: 'neutral', title: t('attachSoon') });
                    return;
                }
                onAttach();
            }}
        >
            <Paperclip className="size-4" aria-hidden="true" />
        </Button>
    );
}

export function ChatComposer({ busy, onAction, onAttach }: ChatComposerProps): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const fieldId: string = useId();
    const [text, setText] = useState<string>('');
    const canSend: boolean = !busy && text.trim() !== '';
    return (
        <form
            className="flex items-center gap-2 border-t border-border p-3"
            onSubmit={(event): void => {
                event.preventDefault();
                if (canSend) {
                    onAction({ type: 'TEXT', text: text.trim() });
                    setText('');
                }
            }}
        >
            <AttachButton onAttach={onAttach} />
            <label htmlFor={fieldId} className="sr-only">
                {t('composerLabel')}
            </label>
            <input
                id={fieldId}
                type="text"
                autoComplete="off"
                value={text}
                maxLength={MAX_TEXT_LENGTH}
                placeholder={t('composerPlaceholder')}
                onChange={(event): void => {
                    setText(event.target.value);
                }}
                className="h-11 min-w-0 flex-1 rounded-full border border-border bg-surface-muted px-4 text-base text-content sm:text-sm"
            />
            <Button type="submit" className="size-11 shrink-0 rounded-full p-0" disabled={!canSend} aria-label={t('send')}>
                <SendHorizontal className="size-4" aria-hidden="true" />
            </Button>
        </form>
    );
}
