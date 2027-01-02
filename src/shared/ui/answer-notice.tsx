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

function NoticeActions({
    action,
    undoLabel,
    undoing,
    onUndo
}: {
    readonly action?: ReactNode;
    readonly undoLabel?: string;
    readonly undoing: boolean;
    readonly onUndo?: () => void;
}): ReactElement | null {
    const hasUndo: boolean = onUndo !== undefined && undoLabel !== undefined;
    if (!hasUndo && (action === undefined || action === null)) {
        return null;
    }
    return (
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
            {action}
            {onUndo !== undefined && undoLabel !== undefined ? <UndoAction label={undoLabel} undoing={undoing} onUndo={onUndo} /> : null}
        </div>
    );
}

export function AnswerNotice(props: AnswerNoticeProps): ReactElement {
    const { message, tone = 'positive', leading, undoLabel, onUndo, undoing = false, action, className }: AnswerNoticeProps = props;
    return (
        <output
            className={cn(
                'flex flex-col gap-2 rounded-md px-3.5 py-2.5 text-sm leading-snug font-semibold sm:flex-row sm:items-center sm:justify-between sm:py-1.5 sm:pe-1.5',
                TONE_CLASS[tone],
                className
            )}
        >
            <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:py-1.5">
                {leading}
                <span className="min-w-0 break-words">{message}</span>
            </div>
            <NoticeActions action={action} undoLabel={undoLabel} undoing={undoing} onUndo={onUndo} />
        </output>
    );
}
