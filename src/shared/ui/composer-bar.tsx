import type { ReactElement } from 'react';
import { ArrowUp, LoaderCircle, Paperclip } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

export interface ComposerBarProps {
    readonly prompt: string;
    readonly onAttach: () => void;
    readonly busy?: boolean;
    readonly disabled?: boolean;
    readonly className?: string;
}

const WRAPPER_CLASS: string =
    'flex-none border-t border-border bg-surface px-4 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] min-[900px]:px-8';

const PILL_CLASS: string =
    'grid w-full grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center gap-1 rounded-[27px] border border-border-strong bg-surface p-1 text-start shadow-control transition-colors hover:bg-surface-muted/60 focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-60';

export function ComposerBar(props: ComposerBarProps): ReactElement {
    const { prompt, onAttach, busy = false, disabled = false, className }: ComposerBarProps = props;
    return (
        <div className={cn(WRAPPER_CLASS, className)}>
            <div className="mx-auto max-w-[720px]">
                <button type="button" disabled={disabled || busy} aria-busy={busy} onClick={onAttach} className={PILL_CLASS}>
                    <span className="grid size-11 place-items-center rounded-full text-content-muted" aria-hidden="true">
                        <Paperclip className="size-5" />
                    </span>
                    <span className="min-w-0 truncate px-1 text-[0.9375rem] leading-normal text-content-muted sm:text-base">{prompt}</span>
                    <span className="grid size-11 place-items-center rounded-full bg-accent-strong text-accent-contrast" aria-hidden="true">
                        {busy ? <LoaderCircle className="size-5 animate-spin" /> : <ArrowUp className="size-5" />}
                    </span>
                </button>
            </div>
        </div>
    );
}
