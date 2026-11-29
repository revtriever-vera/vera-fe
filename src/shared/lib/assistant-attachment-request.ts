import { useEffect } from 'react';

const EVENT_NAME: string = 'vera:assistant-attachment-request';

export function requestAssistantAttachment(): void {
    window.dispatchEvent(new Event(EVENT_NAME));
}

export function useAssistantAttachmentRequests(onRequest: () => void): void {
    useEffect((): (() => void) => {
        window.addEventListener(EVENT_NAME, onRequest);
        return (): void => {
            window.removeEventListener(EVENT_NAME, onRequest);
        };
    }, [onRequest]);
}
