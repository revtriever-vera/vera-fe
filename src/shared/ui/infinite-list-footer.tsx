import { useState, type ReactElement } from 'react';
import { useSentinel } from '@/shared/lib/use-sentinel';
import { Button } from './button';
import { type UiText, useUiText } from './ui-text';

export interface InfiniteListFooterProps {
    readonly itemCount: number;
    readonly hasMore: boolean;
    readonly isLoadingMore: boolean;
    readonly isError: boolean;
    readonly onLoadMore: () => void;
}

function useNewItems(itemCount: number): number {
    const [seen, setSeen] = useState<number>(itemCount);
    const [added, setAdded] = useState<number>(0);
    if (itemCount !== seen) {
        setSeen(itemCount);
        setAdded(seen > 0 && itemCount > seen ? itemCount - seen : 0);
    }
    return added;
}

function FooterAction({ hasMore, isLoadingMore, isError, onLoadMore }: Omit<InfiniteListFooterProps, 'itemCount'>): ReactElement | null {
    const t: UiText = useUiText();
    const sentinel: (node: Element | null) => void = useSentinel({ onVisible: onLoadMore, enabled: hasMore && !isLoadingMore && !isError });

    if (!hasMore) {
        return <p className="text-sm text-content-muted">{t.endOfList}</p>;
    }
    if (isError) {
        return (
            <div role="alert" className="flex flex-col items-center gap-2">
                <p className="text-sm text-content-muted">{t.loadMoreError}</p>
                <Button variant="secondary" onClick={onLoadMore}>
                    {t.tryAgain}
                </Button>
            </div>
        );
    }
    return (
        <div ref={sentinel} className="flex justify-center">
            <Button variant="secondary" loading={isLoadingMore} onClick={onLoadMore}>
                {isLoadingMore ? t.loadingMore : t.loadMore}
            </Button>
        </div>
    );
}

export function InfiniteListFooter({ itemCount, ...action }: Readonly<InfiniteListFooterProps>): ReactElement {
    const t: UiText = useUiText();
    const added: number = useNewItems(itemCount);

    return (
        <div className="flex flex-col items-center gap-2 py-4" aria-busy={action.isLoadingMore}>
            <FooterAction {...action} />
            <p aria-live="polite" className="sr-only">
                {added > 0 ? t.newItemsLoaded(added) : ''}
            </p>
        </div>
    );
}
