import { describe, expect, it } from 'vitest';
import type { NoticeFeedItem } from '../types';
import { internalPath, latestUnseen } from './notice-feed';

function item(id: string, seen: boolean): NoticeFeedItem {
    return { id, type: 'recurring_due', text: id, path: '/spending/recurring', createdAt: '2026-11-28T12:00:00.000Z', sent: true, seen };
}

describe('latestUnseen', () => {
    it('devolve o mais recente ainda não visto', () => {
        expect(latestUnseen({ items: [item('a', true), item('b', false), item('c', false)], unseen: 2 })?.id).toBe('b');
    });

    it('devolve nulo sem lista, sem aviso não visto ou com tudo visto', () => {
        expect(latestUnseen(undefined)).toBeNull();
        expect(latestUnseen({ items: [item('a', true)], unseen: 0 })).toBeNull();
        expect(latestUnseen({ items: [item('a', true)], unseen: 1 })).toBeNull();
    });
});

describe('internalPath', () => {
    it('aceita só caminho interno', () => {
        expect(internalPath('/goals')).toBe('/goals');
        expect(internalPath('https://example.com')).toBeNull();
        expect(internalPath('//example.com')).toBeNull();
        expect(internalPath('goals')).toBeNull();
    });
});
