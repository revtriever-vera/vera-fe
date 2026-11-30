import { useEffect, type RefObject } from 'react';

const FOCUSABLE: string = 'input:not([disabled]), button:not([disabled]), [tabindex]';

function focusTarget(dialog: Element, selector: string): HTMLElement | null {
    const marked: HTMLElement | null = dialog.querySelector<HTMLElement>(selector);
    if (marked === null || marked.matches(FOCUSABLE)) {
        return marked;
    }
    return marked.querySelector<HTMLElement>(FOCUSABLE);
}

export const DISCARD_FOCUS: string = '[data-discard-focus]';
export const STEP_FOCUS: string = '[data-autofocus]';

export function useStepFocus(title: RefObject<HTMLHeadingElement | null>, key: string, selector: string): void {
    useEffect((): void => {
        const heading: HTMLHeadingElement | null = title.current;
        const dialog: Element | null = heading?.closest('[role="dialog"]') ?? null;
        const target: HTMLElement | null = dialog === null ? null : focusTarget(dialog, selector);
        (target ?? heading)?.focus();
    }, [title, key, selector]);
}
