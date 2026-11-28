import { useState, type ChangeEvent } from 'react';
import type { FileIntent } from './use-conversation-files';

export interface FilePicker {
    readonly attach: (input: HTMLInputElement | null) => void;
    readonly open: (accept: string, intent?: FileIntent) => void;
    readonly onChange: (event: ChangeEvent<HTMLInputElement>) => void;
}

export function useFilePicker(onPicked: (file: File, intent: FileIntent) => void): FilePicker {
    const [input, setInput] = useState<HTMLInputElement | null>(null);
    const [intent, setIntent] = useState<FileIntent>({});
    return {
        attach: setInput,
        open: (accept: string, next: FileIntent = {}): void => {
            setIntent(next);
            input?.setAttribute('accept', accept);
            input?.click();
        },
        onChange: (event: ChangeEvent<HTMLInputElement>): void => {
            const file: File | undefined = event.target.files?.[0];
            event.target.value = '';
            setIntent({});
            if (file !== undefined) {
                onPicked(file, intent);
            }
        }
    };
}
