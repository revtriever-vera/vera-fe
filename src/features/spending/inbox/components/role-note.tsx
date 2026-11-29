import type { ReactElement } from 'react';
import { Lock } from 'lucide-react';

export function RoleNote({ text }: { readonly text: string }): ReactElement {
    return (
        <p className="flex items-start gap-2 text-sm text-content-muted">
            <Lock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{text}</span>
        </p>
    );
}
