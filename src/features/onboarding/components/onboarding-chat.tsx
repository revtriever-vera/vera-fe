import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Alert } from '@/shared/ui/alert';
import { onboardingErrorMessage } from '../lib/onboarding-error-message';
import type { FilePicker } from '../lib/use-file-picker';
import type { ConversationAction, OnboardingConversation } from '../types';
import { positionMode } from '../lib/card-fields';
import type { CardFiles } from './cards/card-props';
import { ChatBand } from './chat-band';
import { ChatComposer } from './chat-composer';
import { ChatHeader } from './chat-header';
import { ChatMessages } from './chat-messages';

export interface OnboardingChatProps {
    readonly conversation: OnboardingConversation;
    readonly busy: boolean;
    readonly error: Error | null;
    readonly picker: FilePicker;
    readonly onFile: (file: File) => void;
    readonly onAction: (action: ConversationAction) => void;
}

function ActionError({ error }: { readonly error: Error }): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    return (
        <div className="px-3 pt-3">
            <Alert title={onboardingErrorMessage(t, error)} />
        </div>
    );
}

function HiddenFileInput({ attach, onChange }: Pick<FilePicker, 'attach' | 'onChange'>): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    return <input ref={attach} type="file" hidden aria-label={t('fileInputLabel')} onChange={onChange} />;
}

export function OnboardingChat({ conversation, busy, error, picker, onFile, onAction }: OnboardingChatProps): ReactElement {
    const positions: boolean = conversation.messages.some(
        (message) => message.payload?.open === true && positionMode(message.payload.card) !== undefined
    );
    const files: CardFiles = {
        send: onFile,
        pick: (accept: string): void => {
            picker.open(accept);
        }
    };
    return (
        <section className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col overflow-hidden bg-surface sm:my-4 sm:rounded-card sm:border sm:border-border sm:shadow-card">
            <ChatHeader conversation={conversation} />
            <ChatBand conversation={conversation} busy={busy} onAction={onAction} />
            <div className="scrollbar-faint relative min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5">
                <ChatMessages conversation={conversation} busy={busy} files={files} onAction={onAction} />
            </div>
            {error === null ? null : <ActionError error={error} />}
            <HiddenFileInput attach={picker.attach} onChange={picker.onChange} />
            {positions ? null : (
                <ChatComposer
                    busy={busy}
                    onAction={onAction}
                    onAttach={(): void => {
                        picker.open('');
                    }}
                />
            )}
        </section>
    );
}
