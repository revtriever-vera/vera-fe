import type { ReactElement, ReactNode } from 'react';

export interface HomePageProps {
    readonly children?: ReactNode;
}

export function HomePage({ children }: HomePageProps): ReactElement {
    return (
        <main data-testid="home" className="flex flex-col gap-4">
            {children}
        </main>
    );
}
