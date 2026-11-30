import { useId, useState, type ReactElement, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

export interface DisclosureProps {
    readonly label: string;
    readonly children: ReactNode;
    readonly className?: string;
}

export function Disclosure({ label, children, className }: DisclosureProps): ReactElement {
    const [open, setOpen] = useState<boolean>(false);
    const panelId: string = useId();
    return (
        <div className={cn('flex min-w-0 flex-col gap-3', className)}>
            <button
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={(): void => {
                    setOpen(!open);
                }}
                className="inline-flex min-h-9 items-center gap-1 self-start rounded-control px-1 text-sm font-semibold text-accent-strong hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
                <ChevronDown
                    aria-hidden="true"
                    className={cn('size-4 transition-transform motion-reduce:transition-none', open && 'rotate-180')}
                />
                {label}
            </button>
            <div id={panelId} hidden={!open} className="min-w-0">
                {open ? children : null}
            </div>
        </div>
    );
}
