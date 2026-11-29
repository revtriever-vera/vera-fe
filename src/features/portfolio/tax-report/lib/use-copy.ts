import { useEffect, useState } from 'react';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';

const COPIED_RESET_MS: number = 2000;

export interface CopyState {
    readonly copied: boolean;
    readonly copy: (value: string) => Promise<void>;
}

export function useCopy(failedTitle: string): CopyState {
    const toast: ToastApi = useToast();
    const [copied, setCopied] = useState<boolean>(false);
    useEffect((): (() => void) | undefined => {
        if (!copied) {
            return undefined;
        }
        const timer: number = window.setTimeout((): void => {
            setCopied(false);
        }, COPIED_RESET_MS);
        return (): void => {
            window.clearTimeout(timer);
        };
    }, [copied]);
    const copy = async (value: string): Promise<void> => {
        try {
            await navigator.clipboard.writeText(value);
            setCopied(true);
        } catch {
            toast.show({ tone: 'critical', title: failedTitle, detail: value });
        }
    };
    return { copied, copy };
}
