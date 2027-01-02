import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactElement, type ReactNode, type Ref, type RefObject } from 'react';
import { cn } from '@/shared/lib/cn';
import { type UiText, useUiText } from './ui-text';

type ModalSize = 'default' | 'mid' | 'wide';

type ModalPlacement = 'center' | 'side';

interface ModalProps {
    readonly title: string;
    readonly description?: string;
    readonly onClose: () => void;
    readonly children: ReactNode;
    readonly footer: ReactNode;
    readonly size?: ModalSize;
    readonly leading?: ReactNode;
    readonly fullOnMobile?: boolean;
    readonly placement?: ModalPlacement;
    readonly eyebrow?: string;
    readonly titleRef?: Ref<HTMLHeadingElement>;
}

const FOCUSABLE: string =
    'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function focusableIn(container: HTMLElement): HTMLElement[] {
    return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE));
}

function trapTab(event: KeyboardEvent, dialog: HTMLElement | null): void {
    if (event.key !== 'Tab' || dialog === null) {
        return;
    }
    const items: HTMLElement[] = focusableIn(dialog);
    const first: HTMLElement | undefined = items[0];
    const last: HTMLElement | undefined = items.at(-1);
    const goingBack: boolean = event.shiftKey && (document.activeElement === first || document.activeElement === dialog);
    const goingOut: boolean = !event.shiftKey && document.activeElement === last;
    if (goingBack || goingOut) {
        event.preventDefault();
        (goingBack ? last : first)?.focus();
    }
}

function useInitialFocus(dialog: RefObject<HTMLDivElement | null>): void {
    useEffect((): (() => void) => {
        const previous: Element | null = document.activeElement;
        const node: HTMLDivElement | null = dialog.current;
        if (node !== null && !node.contains(document.activeElement)) {
            (focusableIn(node)[0] ?? node).focus();
        }
        return (): void => {
            if (previous instanceof HTMLElement && previous.isConnected) {
                previous.focus();
            }
        };
    }, [dialog]);
}

const WIDTH: Readonly<Record<ModalSize, string>> = { default: 'max-w-lg', mid: 'max-w-3xl', wide: 'max-w-4xl' };

type ModalHeading = Pick<ModalProps, 'title' | 'description' | 'leading' | 'eyebrow' | 'titleRef'>;

type ModalFrame = Omit<ModalProps, keyof ModalHeading>;

interface ModalHeaderProps {
    readonly titleId: string;
    readonly heading: ModalHeading;
    readonly closeLabel: string;
    readonly onClose: () => void;
}

function ModalHeader({ titleId, heading, closeLabel, onClose }: ModalHeaderProps): ReactElement {
    const { title, description, leading, eyebrow, titleRef }: ModalHeading = heading;
    return (
        <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-2">
            <div className="flex min-w-0 items-center gap-3">
                {leading}
                <div className="flex min-w-0 flex-col gap-1">
                    {eyebrow === undefined ? null : <span className="text-xs font-medium text-content-muted">{eyebrow}</span>}
                    <h2
                        id={titleId}
                        ref={titleRef}
                        tabIndex={titleRef === undefined ? undefined : -1}
                        className="text-lg font-semibold tracking-tight text-content focus-visible:outline-none"
                    >
                        {title}
                    </h2>
                    {description ? <p className="text-sm text-content-muted">{description}</p> : null}
                </div>
            </div>
            <button
                type="button"
                aria-label={closeLabel}
                onClick={onClose}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-control text-content-muted transition-colors hover:bg-surface-muted hover:text-content"
            >
                <X className="h-4 w-4" />
            </button>
        </div>
    );
}

const OPEN_DIALOGS: HTMLElement[] = [];

function topmostDialog(): HTMLElement | undefined {
    const innermost: HTMLElement[] = OPEN_DIALOGS.filter(
        (candidate: HTMLElement): boolean =>
            !OPEN_DIALOGS.some((other: HTMLElement): boolean => other !== candidate && candidate.contains(other))
    );
    return innermost.at(-1);
}

function useKeyboard(onClose: () => void, dialog: RefObject<HTMLDivElement | null>): void {
    useEffect((): (() => void) => {
        const node: HTMLDivElement | null = dialog.current;
        if (node !== null) {
            OPEN_DIALOGS.push(node);
        }
        const onKey = (event: KeyboardEvent): void => {
            if (topmostDialog() !== node) {
                return;
            }
            if (event.key === 'Escape' && !event.defaultPrevented) {
                onClose();
            }
            trapTab(event, dialog.current);
        };
        window.addEventListener('keydown', onKey);
        return (): void => {
            window.removeEventListener('keydown', onKey);
            const index: number = node === null ? -1 : OPEN_DIALOGS.indexOf(node);
            if (index >= 0) {
                OPEN_DIALOGS.splice(index, 1);
            }
        };
    }, [onClose, dialog]);
}

function panelClass(size: ModalSize, fullOnMobile: boolean, placement: ModalPlacement): string {
    if (placement === 'side') {
        return cn(
            'relative flex h-full w-full flex-col overflow-hidden border-l border-border bg-surface shadow-popover outline-none sm:max-w-2xl'
        );
    }
    return cn(
        'relative flex w-full flex-col overflow-hidden border border-border bg-surface shadow-popover outline-none',
        WIDTH[size],
        fullOnMobile ? 'h-full rounded-none sm:h-auto sm:max-h-[90vh] sm:rounded-card' : 'max-h-[90vh] rounded-card'
    );
}

function containerClass(fullOnMobile: boolean, placement: ModalPlacement): string {
    if (placement === 'side') {
        return 'fixed inset-0 z-50 flex items-stretch justify-end p-0';
    }
    return cn('fixed inset-0 z-50 flex items-center justify-center', fullOnMobile ? 'p-0 sm:p-5' : 'p-5');
}

interface ModalBodyProps {
    readonly children: ReactNode;
    readonly footer: ReactNode;
}

function ModalBody({ children, footer }: ModalBodyProps): ReactElement {
    return (
        <>
            <div className="flex-1 overflow-y-auto px-5 py-3">{children}</div>
            {footer === null || footer === undefined ? null : (
                <div className="flex justify-end gap-2 border-t border-border px-5 py-4">{footer}</div>
            )}
        </>
    );
}

function useDialogBehavior(onClose: () => void): RefObject<HTMLDivElement | null> {
    const dialog: RefObject<HTMLDivElement | null> = useRef<HTMLDivElement | null>(null);
    useInitialFocus(dialog);
    useKeyboard(onClose, dialog);
    return dialog;
}

export function Modal({ title, description, leading, eyebrow, titleRef, ...rest }: ModalProps): ReactElement {
    const { onClose, children, footer, size = 'default', fullOnMobile = false, placement = 'center' }: ModalFrame = rest;
    const t: UiText = useUiText();
    const titleId: string = useId();
    const dialog: RefObject<HTMLDivElement | null> = useDialogBehavior(onClose);

    return (
        <div className={containerClass(fullOnMobile, placement)}>
            <button type="button" aria-label={t.close} onClick={onClose} className="absolute inset-0 bg-black/50" />
            {/* eslint-disable-next-line sonar/S6819 -- modal panel with its own focus trap; native dialog would change layout and top-layer behavior */}
            <div
                ref={dialog}
                role="dialog"
                aria-modal="true"
                tabIndex={-1}
                aria-labelledby={titleId}
                className={panelClass(size, fullOnMobile, placement)}
            >
                <ModalHeader
                    titleId={titleId}
                    heading={{ title, description, leading, eyebrow, titleRef }}
                    closeLabel={t.close}
                    onClose={onClose}
                />
                <ModalBody footer={footer}>{children}</ModalBody>
            </div>
        </div>
    );
}
