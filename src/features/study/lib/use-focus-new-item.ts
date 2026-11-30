import { useState } from 'react';
import type { LoadMoreTrigger } from '@/shared/ui/infinite-list-footer';

export interface FocusNewItem {
    readonly focusIndex: number | null;
    readonly onLoadMore: (trigger: LoadMoreTrigger) => void;
}

export function focusOnMount(node: HTMLElement | null): void {
    node?.focus();
}

export function useFocusNewItem(count: number, loadMore: () => void): FocusNewItem {
    const [focusIndex, setFocusIndex] = useState<number | null>(null);
    return {
        focusIndex,
        onLoadMore: (trigger: LoadMoreTrigger): void => {
            if (trigger === 'button') {
                setFocusIndex(count);
            }
            loadMore();
        }
    };
}
