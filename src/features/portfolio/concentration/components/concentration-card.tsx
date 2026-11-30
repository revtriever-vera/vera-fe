import type { ReactElement, ReactNode } from 'react';
import { InfoHint } from '@/shared/ui/info-hint';

export interface ConcentrationCardProps {
    readonly title: string;
    readonly description: string;
    readonly info?: string;
    readonly note?: string;
    readonly action?: ReactNode;
    readonly children: ReactNode;
}

export function ConcentrationCard({ title, description, info, note, action, children }: ConcentrationCardProps): ReactElement {
    return (
        <section className="surface-card flex min-w-0 flex-col gap-2 p-5">
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                        <h3 className="text-base font-semibold">{title}</h3>
                        {info === undefined ? null : <InfoHint title={title} text={info} />}
                    </div>
                    <p className="text-sm text-content-muted">{description}</p>
                </div>
                {action}
            </div>
            {children}
            {note === undefined ? null : <p className="text-xs text-content-muted">{note}</p>}
        </section>
    );
}
