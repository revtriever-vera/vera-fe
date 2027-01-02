import type { ReactElement, ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { Button } from './button';

export type AnswerNoticeTone = 'positive' | 'caution' | 'neutral';

const TONE_CLASS: Readonly<Record<AnswerNoticeTone, string>> = {
    positive: 'bg-positive-soft text-content',
    caution: 'bg-caution-soft text-content',
    neutral: 'bg-surface-muted text-content'
};

export interface AnswerNoticeProps {
    readonly message: string;
    readonly tone?: AnswerNoticeTone;
    readonly leading?: ReactNode;
    readonly undoLabel?: string;
    readonly onUndo?: () => void;
    readonly undoing?: boolean;
    readonly action?: ReactNode;
    readonly className?: string;
}

function UndoAction({
    label,
    undoing,
    onUndo
}: {
    readonly label: string;
    readonly undoing: boolean;
    readonly onUndo: () => void;
}): ReactElement {
    return (
        <Button
            variant="secondary"
            size="sm"
            loading={undoing}
            onClick={onUndo}
            className="min-h-11 border-positive/30 bg-surface px-3.5 text-sm text-positive hover:bg-surface-muted"
        >
            {label}
        </Button>
    );
}

export function AnswerNotice(props: AnswerNoticeProps): ReactElement {
    const { message, tone = 'positive', leading, undoLabel, onUndo, undoing = false, action, className }: AnswerNoticeProps = props;
    const showUndo: boolean = onUndo !== undefined && undoLabel !== undefined;
    return (
        <div
            role="status"
            className={cn(
                'flex flex-wrap items-center justify-between gap-2 rounded-md py-1.5 ps-3.5 pe-1.5 text-sm leading-snug font-semibold',
                TONE_CLASS[tone],
                className
            )}
        >
            <div className="flex min-w-0 flex-1 items-center gap-2.5 py-1.5">
                {leading}
                <span className="min-w-0 break-words">{message}</span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
                {action}
                {showUndo ? <UndoAction label={undoLabel} undoing={undoing} onUndo={onUndo} /> : null}
            </div>
        </div>
    );
}
