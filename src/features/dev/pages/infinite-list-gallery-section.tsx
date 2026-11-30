import { useState, type ReactElement } from 'react';
import { InfiniteListFooter } from '@/shared/ui/infinite-list-footer';

const PAGE_SIZE: number = 5;
const LAST_PAGE_COUNT: number = 15;

interface FooterCaseProps {
    readonly title: string;
    readonly count: number;
    readonly hasMore: boolean;
    readonly isLoadingMore: boolean;
    readonly isError: boolean;
    readonly onLoadMore: () => void;
}

function FooterCase({ title, count, hasMore, isLoadingMore, isError, onLoadMore }: FooterCaseProps): ReactElement {
    return (
        <div className="rounded-card border border-border bg-surface p-3">
            <h3 className="text-xs font-semibold text-content-muted">{title}</h3>
            <InfiniteListFooter
                itemCount={count}
                hasMore={hasMore}
                isLoadingMore={isLoadingMore}
                isError={isError}
                onLoadMore={onLoadMore}
            />
        </div>
    );
}

function noop(): void {
    return undefined;
}

export function InfiniteListSection(): ReactElement {
    const [count, setCount] = useState<number>(PAGE_SIZE);

    return (
        <section className="flex flex-col gap-3">
            <h2 className="text-lg font-bold">Rolagem infinita</h2>
            <div className="grid gap-3 sm:grid-cols-2">
                <FooterCase
                    title="Interativo"
                    count={count}
                    hasMore={count < LAST_PAGE_COUNT}
                    isLoadingMore={false}
                    isError={false}
                    onLoadMore={(): void => {
                        setCount((current: number): number => current + PAGE_SIZE);
                    }}
                />
                <FooterCase title="Carregando" count={PAGE_SIZE} hasMore isLoadingMore isError={false} onLoadMore={noop} />
                <FooterCase title="Erro" count={PAGE_SIZE} hasMore isLoadingMore={false} isError onLoadMore={noop} />
                <FooterCase title="Fim" count={LAST_PAGE_COUNT} hasMore={false} isLoadingMore={false} isError={false} onLoadMore={noop} />
            </div>
        </section>
    );
}
