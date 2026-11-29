import type { ReactElement, ReactNode } from 'react';

export interface ConcentrationCardProps {
    readonly title: string;
    readonly description: string;
    readonly note?: string;
    readonly action?: ReactNode;
    readonly children: ReactNode;
}

export function ConcentrationCard({ title, description, note, action, children }: ConcentrationCardProps): ReactElement {
    return (
        <section className="surface-card flex min-w-0 flex-col gap-2 p-5">
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <h3 className="text-base font-semibold">{title}</h3>
                    <p className="text-sm text-content-muted">{description}</p>
                </div>
                {action}
            </div>
            {children}
            {note === undefined ? null : <p className="text-xs text-content-muted">{note}</p>}
        </section>
    );
}
