import type { ReactElement, ReactNode } from 'react';
import { InfoHint } from '@/shared/ui/info-hint';

export interface EvolutionCardProps {
    readonly title: string;
    readonly info?: string;
    readonly aside?: ReactNode;
    readonly children: ReactNode;
}

export function EvolutionCard({ title, info, aside, children }: EvolutionCardProps): ReactElement {
    return (
        <section className="surface-card flex min-w-0 flex-col gap-3 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                    <h3 className="text-base font-semibold">{title}</h3>
                    {info === undefined ? null : <InfoHint title={title} text={info} />}
                </div>
                {aside}
            </div>
            {children}
        </section>
    );
}
