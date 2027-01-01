import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { POLL_WINDOW_MS } from './sync-polling';
import { useDeadlinePoll } from './use-authorization-tracker';

afterEach((): void => {
    vi.useRealTimers();
});

describe('useDeadlinePoll', () => {
    it('limpa o aviso de tempo esgotado quando o prazo efetivo volta ao futuro', async () => {
        vi.useFakeTimers();
        const start: number = Date.now();
        const onTick: () => void = vi.fn();

        const initial: { readonly deadline: number | undefined } = { deadline: start + 5000 };
        const { result, rerender } = renderHook(
            ({ deadline }: { readonly deadline: number | undefined }): boolean =>
                useDeadlinePoll({ scope: 'conn-1', active: true, deadline, onTick }),
            { initialProps: initial }
        );

        expect(result.current).toBe(false);
        await act(async (): Promise<void> => {
            await vi.advanceTimersByTimeAsync(6000);
        });
        expect(result.current).toBe(true);

        rerender({ deadline: undefined });
        expect(result.current).toBe(false);

        await act(async (): Promise<void> => {
            await vi.advanceTimersByTimeAsync(POLL_WINDOW_MS);
        });
        expect(result.current).toBe(true);

        rerender({ deadline: Date.now() + 10_000 });
        expect(result.current).toBe(false);
    });
});
