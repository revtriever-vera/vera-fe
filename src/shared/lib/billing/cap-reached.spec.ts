import { describe, expect, it } from 'vitest';
import { ApiError } from '@/shared/lib/api/api-error';
import { capReachedOf, isFreeCapReached } from './cap-reached';

function capError(meta: Record<string, unknown>): ApiError {
    return new ApiError({ type: 'usage.cap_reached', title: 'CapReachedError', status: 429, detail: 'cap', requestId: null, meta });
}

describe('capReachedOf', () => {
    it('lê o plano e a data da virada do 429', () => {
        expect(capReachedOf(capError({ plan: 'free', resetsAt: '2026-12-01T03:00:00.000Z' }))).toEqual({
            plan: 'free',
            resetsAt: '2026-12-01T03:00:00.000Z'
        });
    });

    it('sem plano conhecido, devolve plano nulo', () => {
        expect(capReachedOf(capError({ plan: 'gold', resetsAt: 12 }))).toEqual({ plan: null, resetsAt: null });
    });

    it('ignora outro erro e o que não é ApiError', () => {
        const other: ApiError = new ApiError({ type: 'x.y', title: 'X', status: 429, detail: 'x', requestId: null });
        expect(capReachedOf(other)).toBeNull();
        expect(capReachedOf(new Error('rede'))).toBeNull();
        expect(capReachedOf(null)).toBeNull();
    });
});

describe('isFreeCapReached', () => {
    it('só é verdadeiro para o Free', () => {
        expect(isFreeCapReached(capError({ plan: 'free' }))).toBe(true);
        expect(isFreeCapReached(capError({ plan: 'premium' }))).toBe(false);
        expect(isFreeCapReached(capError({}))).toBe(false);
    });
});
