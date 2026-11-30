import { useState, type MouseEvent, type ReactElement, type ReactNode } from 'react';
import * as Tooltip from '@radix-ui/react-tooltip';

export interface BalloonProps {
    readonly text: string;
    readonly children: ReactNode;
}

const SURFACE: string = 'z-[60] rounded-card border border-border bg-surface text-xs leading-normal text-content shadow-card balloon-in';

const BUBBLE: string = `${SURFACE} max-w-[260px] px-3 py-2`;

export function Balloon({ text, children }: BalloonProps): ReactElement {
    return (
        <Tooltip.Provider delayDuration={200}>
            <Tooltip.Root>
                <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
                <Tooltip.Portal>
                    <Tooltip.Content side="bottom" align="center" sideOffset={8} className={BUBBLE} role="tooltip">
                        {text}
                    </Tooltip.Content>
                </Tooltip.Portal>
            </Tooltip.Root>
        </Tooltip.Provider>
    );
}

export interface RichBalloonProps {
    readonly content: ReactNode;
    readonly children: ReactNode;
    readonly label?: string;
    readonly onActivate?: () => void;
    readonly suppressed?: boolean;
}

const RICH_BUBBLE: string = `${SURFACE} max-w-[300px] px-3.5 py-3`;

export function RichBalloon({ content, children, label, onActivate, suppressed = false }: RichBalloonProps): ReactElement {
    const [open, setOpen] = useState<boolean>(false);
    const openOnTouch = (event: MouseEvent<HTMLElement>): void => {
        if (onActivate !== undefined) {
            setOpen(false);
            onActivate();
            return;
        }
        event.preventDefault();
        setOpen(true);
    };
    return (
        <Tooltip.Provider delayDuration={200}>
            <Tooltip.Root open={open && !suppressed} onOpenChange={setOpen}>
                <Tooltip.Trigger asChild onClick={openOnTouch}>
                    {children}
                </Tooltip.Trigger>
                <Tooltip.Portal>
                    <Tooltip.Content side="bottom" align="center" sideOffset={8} className={RICH_BUBBLE} role="tooltip" aria-label={label}>
                        {content}
                    </Tooltip.Content>
                </Tooltip.Portal>
            </Tooltip.Root>
        </Tooltip.Provider>
    );
}
