import type { ReactElement, ReactNode } from 'react';
import { Lock } from 'lucide-react';
import { PremiumAction, type LockAction } from './premium-action';

export interface LockLineProps {
    readonly children: ReactNode;
    readonly action?: LockAction;
    readonly onActionClick?: () => void;
}

export function LockLine({ children, action = 'premium', onActionClick }: LockLineProps): ReactElement {
    return (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5 text-sm text-content-muted">
            <Lock className="size-4 shrink-0 text-content-subtle" aria-hidden="true" />
            <span className="min-w-56 flex-1">{children}</span>
            <PremiumAction action={action} onClick={onActionClick} />
        </div>
    );
}
