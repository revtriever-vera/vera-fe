import { SendHorizontal } from 'lucide-react';
import { useId, useState, type KeyboardEvent, type ReactElement, type RefObject } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { BillingState } from '@/shared/lib/billing/billing-context';
import { formatDayMonth } from '@/shared/lib/billing/billing-dates';
import { useBilling } from '@/shared/lib/billing/use-billing';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { AiLimitReached } from '@/shared/ui/ai-limit-reached';
import { Button } from '@/shared/ui/button';
import { MAX_TURN_LENGTH, type AssistantUsage } from '../types';
import { useAssistantAttachment, type AssistantAttachment } from './assistant-file-field';

export interface AssistantComposerProps {
    readonly inputRef: RefObject<HTMLTextAreaElement | null>;
    readonly usage: AssistantUsage | null;
    readonly busy: boolean;
    readonly canAttach: boolean;
    readonly attachRequest?: number;
    readonly onSend: (text: string, file: File | null) => void;
}

function submitOnEnter(event: KeyboardEvent<HTMLTextAreaElement>, submit: () => void): void {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
        event.preventDefault();
        submit();
    }
}

function PausedNote({ usage }: { readonly usage: AssistantUsage }): ReactElement {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    const locale: SupportedLocale = useLocale();
    const billing: BillingState = useBilling();
    if (billing.plan === 'free') {
        return <AiLimitReached resetsAt={usage.resetsAt} />;
    }
    return (
        <p className="m-0 rounded-control bg-surface-muted px-3 py-2 text-sm text-content">
            {t('composer.paused', { date: formatDayMonth(usage.resetsAt, locale) })}
        </p>
    );
}

function Disclosure({ id }: { readonly id: string }): ReactElement {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    return (
        <p id={id} className="m-0 text-2xs text-content-subtle">
            {t('composer.disclosure')}
        </p>
    );
}

interface ComposerState {
    readonly text: string;
    readonly file: File | null;
    readonly canSend: boolean;
    readonly setText: (text: string) => void;
    readonly setFile: (file: File | null) => void;
    readonly submit: () => void;
}

function useComposerState(paused: boolean, busy: boolean, onSend: (text: string, file: File | null) => void): ComposerState {
    const [text, setText] = useState<string>('');
    const [file, setFile] = useState<File | null>(null);
    const canSend: boolean = !paused && !busy && (text.trim() !== '' || file !== null);
    const submit = (): void => {
        if (canSend) {
            onSend(text.trim(), file);
            setText('');
            setFile(null);
        }
    };
    return { text, file, canSend, setText, setFile, submit };
}

interface FieldProps {
    readonly id: string;
    readonly noteId: string;
    readonly inputRef: RefObject<HTMLTextAreaElement | null>;
    readonly paused: boolean;
    readonly state: ComposerState;
    readonly attach: ReactElement | null;
}

function ComposerField({ id, noteId, inputRef, paused, state, attach }: FieldProps): ReactElement {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    return (
        <div className="flex items-end gap-2">
            <textarea
                id={id}
                ref={inputRef}
                rows={1}
                value={state.text}
                maxLength={MAX_TURN_LENGTH}
                disabled={paused}
                placeholder={state.file === null ? t('composer.placeholder') : t('composer.placeholderFile')}
                aria-describedby={noteId}
                onChange={(event): void => {
                    state.setText(event.target.value);
                }}
                onKeyDown={(event): void => {
                    submitOnEnter(event, state.submit);
                }}
                className="field-sizing-content max-h-48 min-h-11 flex-1 resize-none rounded-control border border-border bg-surface px-3 py-2.5 text-sm text-content disabled:opacity-50"
            />
            {attach}
            <Button type="submit" size="lg" className="w-11 shrink-0 px-0" disabled={!state.canSend} aria-label={t('composer.send')}>
                <SendHorizontal className="size-4" aria-hidden="true" />
            </Button>
        </div>
    );
}

export function AssistantComposer({ inputRef, usage, busy, canAttach, attachRequest = 0, onSend }: AssistantComposerProps): ReactElement {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    const fieldId: string = useId();
    const noteId: string = useId();
    const paused: boolean = usage?.state === 'paused';
    const state: ComposerState = useComposerState(paused, busy, onSend);
    const attachment: AssistantAttachment = useAssistantAttachment({
        file: state.file,
        openRequest: attachRequest,
        onPicked: state.setFile,
        onClear: (): void => {
            state.setFile(null);
        }
    });
    const attaching: boolean = canAttach && !paused;
    return (
        <form
            className="flex flex-col gap-2 p-3"
            onSubmit={(event): void => {
                event.preventDefault();
                state.submit();
            }}
        >
            {usage !== null && paused ? <PausedNote usage={usage} /> : null}
            {attaching ? attachment.status : null}
            <label htmlFor={fieldId} className="sr-only">
                {t('composer.label')}
            </label>
            <ComposerField
                id={fieldId}
                noteId={noteId}
                inputRef={inputRef}
                paused={paused}
                state={state}
                attach={attaching ? attachment.button : null}
            />
            <Disclosure id={noteId} />
        </form>
    );
}
