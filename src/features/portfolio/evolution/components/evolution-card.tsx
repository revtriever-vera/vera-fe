import type { ReactElement, ReactNode } from 'react';

export interface EvolutionCardProps {
    readonly title: string;
    readonly aside?: ReactNode;
    readonly children: ReactNode;
}

export function EvolutionCard({ title, aside, children }: EvolutionCardProps): ReactElement {
    return (
        <section className="surface-card flex min-w-0 flex-col gap-3 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold">{title}</h3>
                {aside}
            </div>
            {children}
        </section>
    );
}
