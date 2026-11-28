import { useRef, useState, type RefObject } from 'react';
import type { UseMutationResult } from '@tanstack/react-query';
import { useConversationFile } from '../api/use-conversation-file.mutation';
import { MAX_FILE_BYTES, type ConversationFileInput, type OnboardingConversation } from '../types';
import { FileTooLargeError } from './file-too-large-error';

export type FileIntent = Omit<ConversationFileInput, 'file'>;

export interface ConversationFiles {
    readonly busy: boolean;
    readonly error: Error | null;
    readonly send: (file: File, intent?: FileIntent) => void;
    readonly resend: (intent: FileIntent) => boolean;
    readonly discard: () => void;
    readonly reset: () => void;
}

export function useConversationFiles(): ConversationFiles {
    const mutation: UseMutationResult<OnboardingConversation, Error, ConversationFileInput> = useConversationFile();
    const held: RefObject<File | null> = useRef<File | null>(null);
    const [rejected, setRejected] = useState<Error | null>(null);
    const send = (file: File, intent: FileIntent = {}): void => {
        mutation.reset();
        if (file.size > MAX_FILE_BYTES) {
            setRejected(new FileTooLargeError(file.name));
            return;
        }
        setRejected(null);
        held.current = file;
        mutation.mutate({ file, ...intent });
    };
    return {
        busy: mutation.isPending,
        error: rejected ?? mutation.error,
        send,
        resend: (intent: FileIntent): boolean => {
            if (held.current === null) {
                return false;
            }
            send(held.current, intent);
            return true;
        },
        discard: (): void => {
            held.current = null;
        },
        reset: (): void => {
            setRejected(null);
            mutation.reset();
        }
    };
}
