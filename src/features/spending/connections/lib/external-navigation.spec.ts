import { describe, expect, it } from 'vitest';
import { safeHttpsUrl } from './external-navigation';

describe('safeHttpsUrl', () => {
    it('aceita URLs https válidas', () => {
        expect(safeHttpsUrl('https://bank.example/oauth?state=1')).toBe('https://bank.example/oauth?state=1');
    });

    it.each([
        null,
        undefined,
        '',
        'http://bank.example/oauth',
        'javascript:alert(1)',
        'data:text/html,hi',
        'https://user:pass@bank.example/oauth',
        '/bank-return?connection=1',
        `https://bank.example/${'a'.repeat(4100)}`
    ])('rejeita %s', (candidate: string | null | undefined) => {
        expect(safeHttpsUrl(candidate)).toBeNull();
    });
});
