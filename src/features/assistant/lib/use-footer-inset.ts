import { useLayoutEffect, type RefObject } from 'react';

export const FOOTER_INSET_VARIABLE: string = '--assistant-footer-inset';

export function useFooterInset(root: RefObject<HTMLElement | null>, footer: RefObject<HTMLElement | null>): void {
    useLayoutEffect((): (() => void) => {
        const rootElement: HTMLElement | null = root.current;
        const footerElement: HTMLElement | null = footer.current;
        if (rootElement === null || footerElement === null) {
            return (): void => undefined;
        }
        const measure = (): void => {
            rootElement.style.setProperty(FOOTER_INSET_VARIABLE, `${String(Math.ceil(footerElement.offsetHeight))}px`);
        };
        measure();
        const observer: ResizeObserver = new ResizeObserver(measure);
        observer.observe(footerElement);
        return (): void => {
            observer.disconnect();
        };
    }, [root, footer]);
}
