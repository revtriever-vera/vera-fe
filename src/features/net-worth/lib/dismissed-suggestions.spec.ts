import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, type RenderHookResult } from '@testing-library/react';
import { readDismissed, useDismissedSuggestions, type DismissedSuggestions } from './dismissed-suggestions';

afterEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
});

describe('useDismissedSuggestions', () => {
    it('guarda o Não por item e por conta, e lembra dele depois', () => {
        const first: RenderHookResult<DismissedSuggestions, unknown> = renderHook(() => useDismissedSuggestions());
        act(() => {
            first.result.current.dismiss('item-1', 'series-1');
        });
        expect(first.result.current.isDismissed('item-1', 'series-1')).toBe(true);
        expect(first.result.current.isDismissed('item-2', 'series-1')).toBe(false);
        const again: RenderHookResult<DismissedSuggestions, unknown> = renderHook(() => useDismissedSuggestions());
        expect(again.result.current.isDismissed('item-1', 'series-1')).toBe(true);
    });

    it('ignora o que não é lista e segue sem o armazenamento do navegador', () => {
        window.localStorage.setItem('vera.netWorth.dismissedSeries', '{"x":1}');
        expect(readDismissed().size).toBe(0);
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation((): string => {
            throw new Error('blocked');
        });
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation((): void => {
            throw new Error('blocked');
        });
        const blocked: RenderHookResult<DismissedSuggestions, unknown> = renderHook(() => useDismissedSuggestions());
        act(() => {
            blocked.result.current.dismiss('item-1', 'series-1');
        });
        expect(blocked.result.current.isDismissed('item-1', 'series-1')).toBe(true);
    });
});
