import { useEffect, useRef, useState, type RefObject } from 'react';
import type { LearnFeedSearch } from '../types';
import { searchTerm } from './learn-search';

const SEARCH_DELAY_MS: number = 300;

type Timer = ReturnType<typeof setTimeout>;

export interface SearchText {
    readonly text: string;
    readonly change: (next: string) => void;
    readonly clear: () => void;
}

function useSyncedText(q: string | undefined): [string, (next: string) => void] {
    const [text, setText] = useState<string>(q ?? '');
    const [seenQ, setSeenQ] = useState<string | undefined>(q);
    if (q !== seenQ) {
        setSeenQ(q);
        if (q === undefined && searchTerm(text) !== undefined) {
            setText('');
        }
    }
    return [text, setText];
}

export function useSearchText(q: string | undefined, onChange: (patch: LearnFeedSearch) => void): SearchText {
    const [text, setText] = useSyncedText(q);
    const timer: RefObject<Timer | null> = useRef<Timer | null>(null);
    useEffect(
        (): (() => void) => (): void => {
            if (timer.current !== null) {
                clearTimeout(timer.current);
            }
        },
        []
    );
    const cancel = (): void => {
        if (timer.current !== null) {
            clearTimeout(timer.current);
        }
    };
    return {
        text,
        change: (next: string): void => {
            setText(next);
            cancel();
            timer.current = setTimeout((): void => {
                const term: string | undefined = searchTerm(next);
                if (term !== q) {
                    onChange({ q: term });
                }
            }, SEARCH_DELAY_MS);
        },
        clear: (): void => {
            cancel();
            setText('');
            onChange({ q: undefined });
        }
    };
}
